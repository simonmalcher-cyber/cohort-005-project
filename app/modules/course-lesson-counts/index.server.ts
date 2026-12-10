import { db } from "~/db";
import { getLessonCounts, type Db } from "./lib/course-lesson-counts";

/**
 * Lesson counts bound to a database. The app uses `courseLessonCounts`,
 * which reads the app database; tests build their own against a test
 * database.
 */
export function createCourseLessonCounts(database: Db) {
  return {
    /**
     * The number of lessons in each course, read in one query however many
     * ids you pass. Every id you pass is a key in the result; a course with
     * no modules or no lessons maps to 0.
     */
    forCourses(courseIds: readonly number[]) {
      return getLessonCounts(database, courseIds);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const courseLessonCounts = /* @__PURE__ */ createCourseLessonCounts(db);
