export type LessonForProgress = {
  durationMinutes: number | null;
  completed: boolean;
};

export type CourseProgress = {
  completionPercent: number;
  knownMinutes: number;
  lessonsWithoutDuration: number;
};

export function summarise(
  lessons: readonly LessonForProgress[]
): CourseProgress {
  return {
    completionPercent: completionPercent(lessons),
    knownMinutes: knownMinutes(lessons),
    lessonsWithoutDuration: lessons.filter(hasNoDuration).length,
  };
}

function completionPercent(lessons: readonly LessonForProgress[]): number {
  const total = lessons.length;
  const completed = lessons.filter((lesson) => lesson.completed).length;
  if (completed === 0) return 0;
  if (completed === total) return 100;
  const rounded = Math.round((completed / total) * 100);
  return Math.min(99, Math.max(1, rounded));
}

function knownMinutes(lessons: readonly LessonForProgress[]): number {
  return lessons.reduce(
    (sum, lesson) => sum + (lesson.durationMinutes ?? 0),
    0
  );
}

function hasNoDuration(lesson: LessonForProgress): boolean {
  return lesson.durationMinutes === null;
}
