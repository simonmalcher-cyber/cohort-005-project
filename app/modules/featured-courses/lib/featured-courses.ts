export const FEATURED_COURSE_COUNT = 3;

export function arrangeFeatured<T>(newestFirst: readonly T[]): T[] {
  const featured = newestFirst.slice(0, FEATURED_COURSE_COUNT);
  if (featured.length < FEATURED_COURSE_COUNT) return featured;
  const [first, second, third] = featured;
  return [first, third, second];
}
