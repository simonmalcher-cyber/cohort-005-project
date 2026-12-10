import { describe, it, expect } from "vitest";
import { pickFeaturedCourses } from "../index";

describe("pickFeaturedCourses", () => {
  it("swaps the second and third of the three newest courses", () => {
    expect(pickFeaturedCourses(["a", "b", "c"])).toEqual(["a", "c", "b"]);
  });

  it("features only three courses", () => {
    expect(pickFeaturedCourses(["a", "b", "c", "d", "e"])).toEqual([
      "a",
      "c",
      "b",
    ]);
  });

  it("keeps the order when there is no third course to swap with", () => {
    expect(pickFeaturedCourses(["a", "b"])).toEqual(["a", "b"]);
    expect(pickFeaturedCourses(["a"])).toEqual(["a"]);
  });

  it("features nothing when there are no courses", () => {
    expect(pickFeaturedCourses([])).toEqual([]);
  });

  it("leaves the list it was given untouched", () => {
    const newestFirst = ["a", "b", "c"];
    pickFeaturedCourses(newestFirst);
    expect(newestFirst).toEqual(["a", "b", "c"]);
  });
});

describe("pickFeaturedCourses with fewer than three courses", () => {
  it("returns a list of its own, not the one it was given", () => {
    const newestFirst = ["a", "b"];
    const featured = pickFeaturedCourses(newestFirst);
    featured.push("z");
    expect(newestFirst).toEqual(["a", "b"]);
  });
});
