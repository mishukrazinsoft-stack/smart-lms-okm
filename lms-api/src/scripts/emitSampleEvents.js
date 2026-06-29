const prisma = require("../config/prisma");
const { initKafka, disconnectKafka } = require("../config/kafka");
const {
  emitCourseCreated,
  emitLessonCreated,
  emitStudentEnrolled,
  emitLessonCompleted
} = require("../services/eventService");

async function main() {
  await initKafka();

  const courses = await prisma.course.findMany({
    include: {
      lessons: true,
      enrollments: {
        include: { user: true }
      }
    }
  });

  for (const course of courses) {
    await emitCourseCreated(course);

    for (const lesson of course.lessons) {
      await emitLessonCreated(lesson, course);
    }

    for (const enrollment of course.enrollments) {
      await emitStudentEnrolled(enrollment.user, course);
    }
  }

  const student = await prisma.user.findUnique({ where: { email: "student@smartlms.local" } });
  const lesson = await prisma.lesson.findFirst({
    where: { title: "Laravel API Routing" },
    include: { course: true }
  });

  if (student && lesson) {
    await emitLessonCompleted(student, lesson, lesson.course);
  }

  console.log("Sample LMS events emitted into Kafka.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectKafka();
    await prisma.$disconnect();
  });
