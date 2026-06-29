const prisma = require("../../config/prisma");
const ApiError = require("../../utils/apiError");
const { emitStudentEnrolled } = require("../../services/eventService");

async function enroll(userId, courseId) {
  const [user, course] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.course.findUnique({ where: { id: courseId } })
  ]);

  if (!user) throw new ApiError(404, "User not found.");
  if (!course) throw new ApiError(404, "Course not found.");
  if (course.status !== "PUBLISHED") throw new ApiError(400, "Only published courses can be enrolled.");

  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    update: { status: "ACTIVE" },
    create: { userId, courseId, status: "ACTIVE" },
    include: {
      course: true
    }
  });

  await emitStudentEnrolled(user, course);

  return enrollment;
}

async function myEnrollments(userId) {
  return prisma.enrollment.findMany({
    where: { userId },
    orderBy: { enrolledAt: "desc" },
    include: {
      course: {
        include: {
          _count: { select: { lessons: true } }
        }
      }
    }
  });
}

module.exports = {
  enroll,
  myEnrollments
};
