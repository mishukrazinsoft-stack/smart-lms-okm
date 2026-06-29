const prisma = require("../config/prisma");
const { hashPassword } = require("../utils/password");

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: "admin@smartlms.local" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@smartlms.local",
      role: "ADMIN",
      passwordHash: await hashPassword("Admin@123")
    }
  });

  const instructor = await prisma.user.upsert({
    where: { email: "instructor@smartlms.local" },
    update: {},
    create: {
      name: "Instructor User",
      email: "instructor@smartlms.local",
      role: "INSTRUCTOR",
      passwordHash: await hashPassword("Instructor@123")
    }
  });

  const student = await prisma.user.upsert({
    where: { email: "student@smartlms.local" },
    update: {},
    create: {
      name: "Student User",
      email: "student@smartlms.local",
      role: "STUDENT",
      passwordHash: await hashPassword("Student@123")
    }
  });

  const courseOne = await prisma.course.upsert({
    where: { slug: "laravel-rest-api-mastery" },
    update: {},
    create: {
      title: "Laravel REST API Mastery",
      slug: "laravel-rest-api-mastery",
      description: "Learn how to build secure REST APIs with Laravel authentication, validation, resources, and deployment.",
      level: "Intermediate",
      category: "Backend Development",
      status: "PUBLISHED",
      publishedAt: new Date(),
      createdById: instructor.id
    }
  });

  const courseTwo = await prisma.course.upsert({
    where: { slug: "vue-dashboard-design" },
    update: {},
    create: {
      title: "Vue Dashboard Design",
      slug: "vue-dashboard-design",
      description: "Design responsive LMS and ERP dashboards using Vue components, API loading states, charts, and error handling.",
      level: "Beginner",
      category: "Frontend Development",
      status: "PUBLISHED",
      publishedAt: new Date(),
      createdById: instructor.id
    }
  });

  const courseThree = await prisma.course.upsert({
    where: { slug: "node-express-api-architecture" },
    update: {},
    create: {
      title: "Node Express API Architecture",
      slug: "node-express-api-architecture",
      description: "Build maintainable Node.js REST APIs with Express MVC, Prisma, authentication, services, and clean controllers.",
      level: "Intermediate",
      category: "Backend Development",
      status: "PUBLISHED",
      publishedAt: new Date(),
      createdById: instructor.id
    }
  });

  const moduleOne = await prisma.module.upsert({
    where: { id: "11111111-1111-1111-1111-111111111111" },
    update: {},
    create: {
      id: "11111111-1111-1111-1111-111111111111",
      title: "API Foundations",
      order: 1,
      courseId: courseOne.id
    }
  });

  await prisma.lesson.upsert({
    where: { id: "22222222-2222-2222-2222-222222222221" },
    update: {},
    create: {
      id: "22222222-2222-2222-2222-222222222221",
      title: "Laravel API Routing",
      content: "Create API routes, controllers, and resource responses.",
      type: "TEXT",
      durationMinutes: 15,
      order: 1,
      courseId: courseOne.id,
      moduleId: moduleOne.id
    }
  });

  await prisma.lesson.upsert({
    where: { id: "22222222-2222-2222-2222-222222222222" },
    update: {},
    create: {
      id: "22222222-2222-2222-2222-222222222222",
      title: "Laravel Sanctum Authentication",
      content: "Protect APIs using token authentication and middleware.",
      type: "TEXT",
      durationMinutes: 25,
      order: 2,
      courseId: courseOne.id,
      moduleId: moduleOne.id
    }
  });

  await prisma.lesson.upsert({
    where: { id: "33333333-3333-3333-3333-333333333331" },
    update: {},
    create: {
      id: "33333333-3333-3333-3333-333333333331",
      title: "Express MVC Folder Structure",
      content: "Organize routes, controllers, services, middlewares, and configs.",
      type: "TEXT",
      durationMinutes: 20,
      order: 1,
      courseId: courseThree.id
    }
  });

  await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId: student.id,
        courseId: courseOne.id
      }
    },
    update: {},
    create: {
      userId: student.id,
      courseId: courseOne.id,
      status: "ACTIVE"
    }
  });

  const quiz = await prisma.quiz.upsert({
    where: { id: "44444444-4444-4444-4444-444444444444" },
    update: {},
    create: {
      id: "44444444-4444-4444-4444-444444444444",
      title: "Laravel API Basics Exam",
      passMark: 2,
      courseId: courseOne.id
    }
  });

  await prisma.question.upsert({
    where: { id: "55555555-5555-5555-5555-555555555551" },
    update: {},
    create: {
      id: "55555555-5555-5555-5555-555555555551",
      quizId: quiz.id,
      text: "Laravel API routes are usually placed in routes/api.php.",
      correctBoolean: true,
      mark: 1
    }
  });

  await prisma.question.upsert({
    where: { id: "55555555-5555-5555-5555-555555555552" },
    update: {},
    create: {
      id: "55555555-5555-5555-5555-555555555552",
      quizId: quiz.id,
      text: "Sanctum cannot be used for API token authentication.",
      correctBoolean: false,
      mark: 1
    }
  });

  console.log("Seed completed.");
  console.log("Admin:", admin.email, "Password: Admin@123");
  console.log("Instructor:", instructor.email, "Password: Instructor@123");
  console.log("Student:", student.email, "Password: Student@123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
