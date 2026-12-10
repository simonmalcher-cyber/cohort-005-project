import { eq, inArray, sql } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import type * as schema from "~/db/schema";
import { lessons, modules } from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

export function getLessonCounts(
  database: Db,
  courseIds: readonly number[]
): Map<number, number> {
  const counts = new Map<number, number>(courseIds.map((id) => [id, 0]));

  const rows = database
    .select({
      courseId: modules.courseId,
      count: sql<number>`count(*)`,
    })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, [...courseIds]))
    .groupBy(modules.courseId)
    .all();

  for (const row of rows) counts.set(row.courseId, row.count);

  return counts;
}
