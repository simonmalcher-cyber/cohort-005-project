import {
  summarise,
  type CourseProgress,
  type LessonForProgress,
} from "./lib/course-progress";

export type { CourseProgress, LessonForProgress };

/**
 * Works out a Student's Completion on a course and the course's duration
 * from its lessons. Completion counts lessons; the duration adds up only the
 * durations that are known and reports the lessons without one separately.
 * The rule is ADR 0015.
 */
export function summariseCourseProgress(
  lessons: readonly LessonForProgress[]
): CourseProgress {
  return summarise(lessons);
}
