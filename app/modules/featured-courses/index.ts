import { arrangeFeatured } from "./lib/featured-courses";

/**
 * Picks the courses the landing page features, in the order it shows them.
 * Pass the published courses newest first. The order is ADR 0014.
 */
export function pickFeaturedCourses<T>(newestFirst: readonly T[]): T[] {
  return arrangeFeatured(newestFirst);
}
