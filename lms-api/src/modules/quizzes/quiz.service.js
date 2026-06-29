const { z } = require("zod");
const prisma = require("../../config/prisma");
const ApiError = require("../../utils/apiError");
const { emitQuizSubmitted } = require("../../services/eventService");

const createQuizSchema = z.object({
  title: z.string().min(2),
  passMark: z.number().int().nonnegative().default(5)
});

const addQuestionSchema = z.object({
  text: z.string().min(5),
  correctBoolean: z.boolean(),
  mark: z.number().int().positive().default(1)
});

const submitSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      answerBoolean: z.boolean()
    })
  )
});

async function createQuiz(courseId, payload) {
  const data = createQuizSchema.parse(payload);

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found.");

  return prisma.quiz.create({
    data: {
      ...data,
      courseId
    }
  });
}

async function addQuestion(quizId, payload) {
  const data = addQuestionSchema.parse(payload);

  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw new ApiError(404, "Quiz not found.");

  return prisma.question.create({
    data: {
      ...data,
      quizId
    }
  });
}

async function submitQuiz(userId, quizId, payload) {
  const data = submitSchema.parse(payload);

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { questions: true }
  });

  if (!quiz) throw new ApiError(404, "Quiz not found.");

  const answerMap = new Map(data.answers.map((answer) => [answer.questionId, answer.answerBoolean]));

  let score = 0;
  let totalMarks = 0;

  for (const question of quiz.questions) {
    totalMarks += question.mark;
    if (answerMap.get(question.id) === question.correctBoolean) {
      score += question.mark;
    }
  }

  const passed = score >= quiz.passMark;

  const attempt = await prisma.quizAttempt.create({
    data: {
      userId,
      quizId,
      score,
      totalMarks,
      passed
    }
  });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  await emitQuizSubmitted(user, quiz, score, passed);

  return attempt;
}

module.exports = {
  createQuiz,
  addQuestion,
  submitQuiz
};
