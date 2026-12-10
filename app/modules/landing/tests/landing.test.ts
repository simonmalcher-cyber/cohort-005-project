import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLanding, FEATURED_COURSE_LIMIT } from "../index.server";

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
});

// ─── Fixtures ───
// The landing module only reads, so rows go in directly. Kept in one place
// so a schema change touches only this block.

let slugCounter = 0;

function addCourse(
  title: string,
  createdAt: string,
  status: CourseStatus = CourseStatus.Published
) {
  slugCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `course-${slugCounter}`,
      description: `${title} description`,
      salesCopy: markdown(`## ${title}`),
      instructorId: base.instructor.id,
      categoryId: base.category.id,
      status,
      createdAt,
    })
    .returning()
    .get();
}

function addLessons(courseId: number, perModule: number[]) {
  perModule.forEach((lessonCount, moduleIndex) => {
    const mod = db
      .insert(schema.modules)
      .values({
        courseId,
        title: `Module ${moduleIndex}`,
        position: moduleIndex,
      })
      .returning()
      .get();
    for (let i = 0; i < lessonCount; i++) {
      db.insert(schema.lessons)
        .values({ moduleId: mod.id, title: `Lesson ${i}`, position: i })
        .run();
    }
  });
}

function addCategory(name: string) {
  db.insert(schema.categories).values({ name, slug: name.toLowerCase() }).run();
}

function featuredTitles() {
  return createLanding(db)
    .get()
    .featuredCourses.map((course) => course.title);
}

describe("landing.get", () => {
  it("features the newest published courses first, at most three", () => {
    addCourse("January", "2099-01-01T00:00:00.000Z");
    addCourse("March", "2099-03-01T00:00:00.000Z");
    addCourse("February", "2099-02-01T00:00:00.000Z");
    addCourse("April", "2099-04-01T00:00:00.000Z");

    expect(FEATURED_COURSE_LIMIT).toBe(3);
    expect(featuredTitles()).toEqual(["April", "March", "February"]);
  });

  it("leaves draft and archived courses out of the features and the count", () => {
    addCourse("Draft", "2099-01-01T00:00:00.000Z", CourseStatus.Draft);
    addCourse("Archived", "2099-01-02T00:00:00.000Z", CourseStatus.Archived);

    const page = createLanding(db).get();

    expect(page.featuredCourses.map((c) => c.title)).toEqual(["Test Course"]);
    expect(page.publishedCourseCount).toBe(1);
  });

  it("counts every published course, not only the featured ones", () => {
    for (let month = 1; month <= 5; month++) {
      addCourse(`Course ${month}`, `2026-0${month}-01T00:00:00.000Z`);
    }

    const page = createLanding(db).get();

    expect(page.featuredCourses).toHaveLength(3);
    expect(page.publishedCourseCount).toBe(6);
  });

  it("counts every lesson across a course's modules", () => {
    const course = addCourse("Deep", "2099-01-01T00:00:00.000Z");
    addLessons(course.id, [2, 3]);
    addLessons(base.course.id, [1]);

    const [deep, other] = createLanding(db).get().featuredCourses;

    expect(deep).toMatchObject({ title: "Deep", lessonCount: 5 });
    expect(other).toMatchObject({ title: "Test Course", lessonCount: 1 });
  });

  it("gives a course with no modules zero lessons", () => {
    const [course] = createLanding(db).get().featuredCourses;
    expect(course.lessonCount).toBe(0);
  });

  it("names the instructor and category of each featured course", () => {
    const [course] = createLanding(db).get().featuredCourses;
    expect(course).toMatchObject({
      instructorName: "Test Instructor",
      categoryName: "Programming",
      slug: "test-course",
    });
  });

  it("counts every category", () => {
    addCategory("Design");
    addCategory("Data");
    expect(createLanding(db).get().categoryCount).toBe(3);
  });

  it("returns empty figures for an empty catalogue", () => {
    const empty = createTestDb();
    expect(createLanding(empty).get()).toEqual({
      featuredCourses: [],
      publishedCourseCount: 0,
      categoryCount: 0,
    });
  });
});
