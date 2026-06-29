const { z } = require("zod");
const slugify = require("slugify");
const prisma = require("../../config/prisma");
const ApiError = require("../../utils/apiError");
const { emitCourseCreated, emitLessonCreated } = require("../../services/eventService");

const createCourseSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  level: z.string().min(2).default("Beginner"),
  category: z.string().min(2).default("General"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT")
});

const createModuleSchema = z.object({
  title: z.string().min(2),
  order: z.number().int().positive().default(1)
});

const createLessonSchema = z.object({
  title: z.string().min(2),
  content: z.string().min(2),
  type: z.enum(["TEXT", "VIDEO", "AUDIO", "DOCUMENT", "LIVE"]).default("TEXT"),
  durationMinutes: z.number().int().positive().default(10),
  order: z.number().int().positive().default(1),
  moduleId: z.string().uuid().optional()
});

async function uniqueSlug(title) {
  const base = slugify(title, { lower: true, strict: true });
  let candidate = base;
  let count = 1;

  while (await prisma.course.findUnique({ where: { slug: candidate } })) {
    count += 1;
    candidate = `${base}-${count}`;
  }

  return candidate;
}

async function listCourses(query) {
  const page = Math.max(Number(query.page || 1), 1);
  const limit = Math.min(Math.max(Number(query.limit || 10), 1), 50);
  const search = query.search?.trim();

  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { category: { contains: search, mode: "insensitive" } }
          ]
        }
      : {})
  };

  const [items, total] = await Promise.all([
    prisma.course.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        _count: { select: { lessons: true, enrollments: true } }
      }
    }),
    prisma.course.count({ where })
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

async function createCourse(payload, userId) {
  const data = createCourseSchema.parse(payload);

  const course = await prisma.course.create({
    data: {
      ...data,
      slug: await uniqueSlug(data.title),
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      createdById: userId
    }
  });

  await emitCourseCreated(course);
  return course;
}

async function getCourse(id) {
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } } }
      },
      lessons: { orderBy: { order: "asc" } },
      quizzes: { include: { questions: true } },
      createdBy: { select: { id: true, name: true, email: true } }
    }
  });

  if (!course) {
    throw new ApiError(404, "Course not found.");
  }

  return course;
}

async function addModule(courseId, payload) {
  const data = createModuleSchema.parse(payload);
  await getCourse(courseId);

  return prisma.module.create({
    data: {
      ...data,
      courseId
    }
  });
}

async function addLesson(courseId, payload) {
  const data = createLessonSchema.parse(payload);
  const course = await getCourse(courseId);

  if (data.moduleId) {
    const module = await prisma.module.findFirst({
      where: { id: data.moduleId, courseId }
    });

    if (!module) {
      throw new ApiError(404, "Module not found inside this course.");
    }
  }

  const lesson = await prisma.lesson.create({
    data: {
      ...data,
      courseId
    }
  });

  await emitLessonCreated(lesson, course);
  return lesson;
}

module.exports = {
  listCourses,
  createCourse,
  getCourse,
  addModule,
  addLesson
};
