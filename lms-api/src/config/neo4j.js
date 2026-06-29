const neo4j = require("neo4j-driver");
const env = require("./env");

const driver = neo4j.driver(
  env.neo4jUri,
  neo4j.auth.basic(env.neo4jUser, env.neo4jPassword),
  {
    maxConnectionPoolSize: 20
  }
);

async function verifyNeo4j() {
  const session = driver.session();
  try {
    await session.run("RETURN 1 AS ok");
    console.log("Neo4j driver connected from LMS API.");
  } finally {
    await session.close();
  }
}

module.exports = {
  neo4jDriver: driver,
  verifyNeo4j
};
