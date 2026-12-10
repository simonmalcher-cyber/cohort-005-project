import { describe, it, expect, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { createRoutesStub } from "react-router";
import type { ComponentProps } from "react";
import type { Route } from "./+types/home";
import { getCountryTierInfo } from "~/lib/ppp";

vi.mock("~/db", () => ({ db: {} }));

const { default: Home } = await import("./home");

function renderHome() {
  const loaderData: Route.ComponentProps["loaderData"] = {
    featuredCourses: [],
    totalCourses: 0,
    totalCategories: 0,
    users: [],
    currentUser: null,
    devCountry: null,
    countryTierInfo: getCountryTierInfo(null),
    countries: [],
  };
  const Stub = createRoutesStub([
    {
      id: "home",
      path: "/",
      Component: () => (
        <Home {...({ loaderData } as unknown as ComponentProps<typeof Home>)} />
      ),
    },
  ]);
  return renderToString(<Stub initialEntries={["/"]} />);
}

describe("home hero", () => {
  it("links to the course catalogue with a button labelled Jetzt starten", () => {
    const html = renderHome();
    expect(html).toMatch(/<a[^>]*href="\/courses"[^>]*>Jetzt starten/);
  });
});
