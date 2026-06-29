const { publishEvent } = require("../config/kafka");

function entity(type, key, name, extra = {}) {
  return {
    type,
    key,
    name,
    ...extra
  };
}

async function emitCourseCreated(course) {
  return publishEvent({
    eventType: "COURSE_CREATED",
    text: `Course ${course.title} teaches ${course.category}.`,
    triples: [
      {
        subject: entity("Course", `course:${course.id}`, course.title, { id: course.id }),
        predicate: "teaches",
        object: entity("Topic", `topic:${course.category.toLowerCase()}`, course.category),
        tense: "Present"
      },
      {
        subject: entity("Course", `course:${course.id}`, course.title, { id: course.id }),
        predicate: "has_level",
        object: entity("Level", `level:${course.level.toLowerCase()}`, course.level),
        tense: "Present"
      }
    ],
    metadata: {
      courseId: course.id,
      category: course.category,
      level: course.level
    }
  });
}

async function emitLessonCreated(lesson, course) {
  return publishEvent({
    eventType: "LESSON_CREATED",
    text: `Lesson ${lesson.title} belongs to course ${course.title}.`,
    triples: [
      {
        subject: entity("Lesson", `lesson:${lesson.id}`, lesson.title, { id: lesson.id }),
        predicate: "part_of",
        object: entity("Course", `course:${course.id}`, course.title, { id: course.id }),
        tense: "Present"
      },
      {
        subject: entity("Lesson", `lesson:${lesson.id}`, lesson.title, { id: lesson.id }),
        predicate: "explains",
        object: entity("Topic", `topic:${course.category.toLowerCase()}`, course.category),
        tense: "Present"
      }
    ],
    metadata: {
      lessonId: lesson.id,
      courseId: course.id
    }
  });
}

async function emitStudentEnrolled(user, course) {
  return publishEvent({
    eventType: "STUDENT_ENROLLED",
    text: `Student ${user.name} enrolled in course ${course.title}.`,
    triples: [
      {
        subject: entity("Student", `student:${user.id}`, user.name, { id: user.id }),
        predicate: "enrolled_in",
        object: entity("Course", `course:${course.id}`, course.title, { id: course.id }),
        tense: "Past"
      }
    ],
    metadata: {
      studentId: user.id,
      courseId: course.id
    }
  });
}

async function emitLessonCompleted(user, lesson, course) {
  return publishEvent({
    eventType: "LESSON_COMPLETED",
    text: `Student ${user.name} completed lesson ${lesson.title}.`,
    triples: [
      {
        subject: entity("Student", `student:${user.id}`, user.name, { id: user.id }),
        predicate: "completed",
        object: entity("Lesson", `lesson:${lesson.id}`, lesson.title, { id: lesson.id }),
        tense: "Past"
      },
      {
        subject: entity("Student", `student:${user.id}`, user.name, { id: user.id }),
        predicate: "studied",
        object: entity("Topic", `topic:${course.category.toLowerCase()}`, course.category),
        tense: "Past"
      }
    ],
    metadata: {
      studentId: user.id,
      lessonId: lesson.id,
      courseId: course.id
    }
  });
}

async function emitQuizSubmitted(user, quiz, score, passed) {
  return publishEvent({
    eventType: "QUIZ_SUBMITTED",
    text: `Student ${user.name} submitted quiz ${quiz.title}.`,
    triples: [
      {
        subject: entity("Student", `student:${user.id}`, user.name, { id: user.id }),
        predicate: passed ? "passed" : "failed",
        object: entity("Quiz", `quiz:${quiz.id}`, quiz.title, { id: quiz.id }),
        tense: "Past"
      }
    ],
    metadata: {
      studentId: user.id,
      quizId: quiz.id,
      score,
      passed
    }
  });
}

module.exports = {
  emitCourseCreated,
  emitLessonCreated,
  emitStudentEnrolled,
  emitLessonCompleted,
  emitQuizSubmitted
};
