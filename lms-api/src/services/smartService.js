const { neo4jDriver } = require("../config/neo4j");
const prisma = require("../config/prisma");

function extractCourseId(entityKey) {
  if (!entityKey || !entityKey.startsWith("course:")) return null;
  return entityKey.replace("course:", "");
}

async function getRecommendationsForStudent(studentId) {
  const session = neo4jDriver.session();

  try {
    const query = `
      MATCH (student:Entity {key: $studentKey})
      OPTIONAL MATCH (student)-[:ACTION {predicate: 'studied'}]->(topic:Entity)<-[:ACTION {predicate: 'teaches'}]-(recommended:Entity)
      WHERE recommended.key STARTS WITH 'course:'
      WITH student, collect(DISTINCT recommended) AS topicCourses
      OPTIONAL MATCH (student)-[:ACTION {predicate: 'enrolled_in'}]->(enrolled:Entity)
      WITH topicCourses, collect(DISTINCT enrolled.key) AS enrolledKeys
      UNWIND topicCourses AS course
      WITH course, enrolledKeys
      WHERE NOT course.key IN enrolledKeys
      RETURN DISTINCT course.key AS courseKey, course.name AS courseName
      LIMIT 10
    `;

    const result = await session.run(query, {
      studentKey: `student:${studentId}`
    });

    const courseIds = result.records
      .map((record) => extractCourseId(record.get("courseKey")))
      .filter(Boolean);

    if (!courseIds.length) {
      const fallback = await prisma.course.findMany({
        where: { status: "PUBLISHED" },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          slug: true,
          category: true,
          level: true,
          description: true
        }
      });

      return {
        source: "fallback:latest-published-courses",
        items: fallback
      };
    }

    const courses = await prisma.course.findMany({
      where: {
        id: { in: courseIds },
        status: "PUBLISHED"
      },
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        level: true,
        description: true
      }
    });

    return {
      source: "neo4j:topic-graph",
      items: courses
    };
  } finally {
    await session.close();
  }
}

async function getStudentGraphSummary(studentId) {
  const session = neo4jDriver.session();

  try {
    const result = await session.run(
      `
      MATCH (student:Entity {key: $studentKey})-[r:ACTION]->(target:Entity)
      RETURN r.predicate AS predicate, target.type AS targetType, target.name AS targetName, r.timestamp AS timestamp
      ORDER BY r.timestamp DESC
      LIMIT 25
      `,
      { studentKey: `student:${studentId}` }
    );

    return result.records.map((record) => ({
      predicate: record.get("predicate"),
      targetType: record.get("targetType"),
      targetName: record.get("targetName"),
      timestamp: record.get("timestamp")
    }));
  } finally {
    await session.close();
  }
}

module.exports = {
  getRecommendationsForStudent,
  getStudentGraphSummary
};
