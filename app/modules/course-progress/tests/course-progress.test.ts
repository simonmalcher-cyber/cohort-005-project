import { describe, it, expect } from "vitest";
import { summariseCourseProgress, type LessonForProgress } from "../index";

function lesson(
  durationMinutes: number | null,
  completed = false
): LessonForProgress {
  return { durationMinutes, completed };
}

function lessons(
  count: number,
  durationMinutes: number,
  completedCount: number
) {
  return Array.from({ length: count }, (_, i) =>
    lesson(durationMinutes, i < completedCount)
  );
}

describe("summariseCourseProgress", () => {
  it("G1: counts lessons, not minutes, for Completion", () => {
    expect(
      summariseCourseProgress([lesson(10, true), lesson(20), lesson(30)])
    ).toEqual({
      completionPercent: 33,
      knownMinutes: 60,
      lessonsWithoutDuration: 0,
    });
  });

  it("G2: adds no made-up minutes for lessons without a duration", () => {
    expect(
      summariseCourseProgress([lesson(10, true), lesson(null), lesson(null)])
    ).toEqual({
      completionPercent: 33,
      knownMinutes: 10,
      lessonsWithoutDuration: 2,
    });
  });

  it("G3: reaches 100 when every lesson is completed, duration or not", () => {
    expect(
      summariseCourseProgress([
        lesson(10, true),
        lesson(20, true),
        lesson(null, true),
      ])
    ).toEqual({
      completionPercent: 100,
      knownMinutes: 30,
      lessonsWithoutDuration: 1,
    });
  });

  it("G4: reports 0 known minutes when no lesson has a duration", () => {
    expect(summariseCourseProgress([lesson(null), lesson(null)])).toEqual({
      completionPercent: 0,
      knownMinutes: 0,
      lessonsWithoutDuration: 2,
    });
  });

  it("G5: treats a duration of 0 as known", () => {
    expect(summariseCourseProgress([lesson(0, true), lesson(10)])).toEqual({
      completionPercent: 50,
      knownMinutes: 10,
      lessonsWithoutDuration: 0,
    });
  });

  it("G6: rounds half up to whole percent", () => {
    expect(summariseCourseProgress(lessons(3, 10, 2))).toEqual({
      completionPercent: 67,
      knownMinutes: 30,
      lessonsWithoutDuration: 0,
    });
  });

  it("rounds an exact half up, even where dividing first lands below it", () => {
    expect(summariseCourseProgress(lessons(40, 1, 23)).completionPercent).toBe(
      58
    );
    expect(summariseCourseProgress(lessons(200, 1, 29)).completionPercent).toBe(
      15
    );
  });

  it("R1: a course with no lessons is 0 everywhere", () => {
    expect(summariseCourseProgress([])).toEqual({
      completionPercent: 0,
      knownMinutes: 0,
      lessonsWithoutDuration: 0,
    });
  });

  it("R2: never rounds up to 100 while a lesson is left", () => {
    expect(summariseCourseProgress(lessons(200, 5, 199))).toEqual({
      completionPercent: 99,
      knownMinutes: 1000,
      lessonsWithoutDuration: 0,
    });
  });

  it("R3: never rounds down to 0 once a lesson is completed", () => {
    expect(summariseCourseProgress(lessons(300, 5, 1))).toEqual({
      completionPercent: 1,
      knownMinutes: 1500,
      lessonsWithoutDuration: 0,
    });
  });
});
