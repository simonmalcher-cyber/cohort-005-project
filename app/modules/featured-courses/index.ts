import { arrangeFeatured } from "./lib/featured-courses";

/**
 * Picks the courses the landing page features, in the order it shows them:
 * the newest course first, then the third-newest, then the second-newest.
 * Pass the published courses newest first.
 */
export function pickFeaturedCourses<T>(newestFirst: readonly T[]): T[] {
  return arrangeFeatured(newestFirst);
}
