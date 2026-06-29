const prisma = require("../../config/prisma");
const ApiError = require("../../utils/apiError");
const { emitLessonCompleted } = require("../../services/eventService");

async function issueCertificateIfCompleted(userId, courseId) {
  const [totalLessons, completedLessons] = await Promise.all([
    prisma.lesson.count({ where: { courseId } }),
    prisma.lessonProgress.count({
      where: {
        userId,
        courseId,
        status: "COMPLETED"
      }
    })
  ]);

  if (totalLessons === 0 || completedLessons < totalLessons) {
    return null;
  }

  await prisma.enrollment.updateMany({
    where: { userId, courseId },
    data: { status: "COMPLETED", completedAt: new Date() }
  });

  return prisma.certificate.upsert({
    where: {
      userId_courseId: { userId, courseId }
    },
    update: {},
    create: {
      userId,
      courseId,
      code: `CERT-${courseId.slice(0, 8).toUpperCase()}-${userId.slice(0, 8).toUpperCase()}`
    }
  });
}

async function completeLesson(userId, lessonId) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { course: true }
  });

  if (!lesson) {
    throw new ApiError(404, "Lesson not found.");
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: lesson.courseId
      }
    }
  });

  if (!enrollment) {
    throw new ApiError(400, "You must enroll in this course before completing lessons.");
  }

  const progress = await prisma.lessonProgress.upsert({
    where: {
      userId_lessonId: {
        userId,
        lessonId
      }
    },
    update: {
      status: "COMPLETED",
      completedAt: new Date()
    },
    create: {
      userId,
      lessonId,
      courseId: lesson.courseId,
      status: "COMPLETED",
      completedAt: new Date()
    }
  });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  await emitLessonCompleted(user, lesson, lesson.course);

  const certificate = await issueCertificateIfCompleted(userId, lesson.courseId);

  return {
    progress,
    certificate
  };
}

async function myProgress(userId, courseId) {
  return prisma.lessonProgress.findMany({
    where: {
      userId,
      ...(courseId ? { courseId } : {})
    },
    orderBy: { updatedAt: "desc" },
    include: {
      lesson: true
    }
  });
}

module.exports = {
  completeLesson,
  myProgress
};
