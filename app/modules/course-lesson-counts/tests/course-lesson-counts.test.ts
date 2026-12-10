import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { markdown } from "~/lib/text";
import { createCourseLessonCounts } from "../index.server";

let db: TestDb;
let instructorId: number;
let categoryId: number;
let courseId: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  instructorId = base.instructor.id;
  categoryId = base.category.id;
  courseId = base.course.id;
});

// ─── Fixtures ───
// The module only reads; nothing in it writes courses, modules or lessons,
// so rows go in directly. Kept in one place so a schema change touches only
// this block.

let slugCounter = 0;

function addCourse() {
  slugCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title: `Course ${slugCounter}`,
      slug: `course-${slugCounter}`,
      description: "A course",
      salesCopy: markdown("Sales copy"),
      instructorId,
      categoryId,
      status: schema.CourseStatus.Published,
    })
    .returning()
    .get().id;
}

function addModule(forCourseId: number, lessonCount: number) {
  const moduleId = db
    .insert(schema.modules)
    .values({ courseId: forCourseId, title: "Module", position: 1 })
    .returning()
    .get().id;
  for (let i = 0; i < lessonCount; i++) {
    db.insert(schema.lessons)
      .values({ moduleId, title: `Lesson ${i + 1}`, position: i + 1 })
      .run();
  }
}

function countsFor(courseIds: number[]) {
  return Object.fromEntries(createCourseLessonCounts(db).forCourses(courseIds));
}

describe("courseLessonCounts.forCourses", () => {
  it("sums lessons across every module of each course", () => {
    const second = addCourse();
    addModule(courseId, 3);
    addModule(courseId, 2);
    addModule(second, 4);

    expect(countsFor([courseId, second])).toEqual({
      [courseId]: 5,
      [second]: 4,
    });
  });

  it("gives 0 for a course with no modules", () => {
    const empty = addCourse();
    addModule(courseId, 2);

    expect(countsFor([courseId, empty])).toEqual({
      [courseId]: 2,
      [empty]: 0,
    });
  });

  it("gives 0 for a course whose modules have no lessons", () => {
    addModule(courseId, 0);

    expect(countsFor([courseId])).toEqual({ [courseId]: 0 });
  });

  it("leaves out courses whose ids were not asked for", () => {
    const other = addCourse();
    addModule(courseId, 1);
    addModule(other, 7);

    expect(countsFor([courseId])).toEqual({ [courseId]: 1 });
  });

  it("returns an empty map for no ids", () => {
    addModule(courseId, 2);

    expect(countsFor([])).toEqual({});
  });
});
