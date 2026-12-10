import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import Home from "./home";
import type { Route } from "./+types/home";
import { COUNTRIES, getCountryTierInfo } from "~/lib/ppp";

function renderHome() {
  const loaderData: Route.ComponentProps["loaderData"] = {
    featuredCourses: [],
    totalCourses: 0,
    totalCategories: 0,
    users: [],
    currentUser: null,
    devCountry: null,
    countryTierInfo: getCountryTierInfo(null),
    countries: COUNTRIES,
  };
  const router = createMemoryRouter(
    [
      {
        id: "home",
        path: "/",
        Component: () => <Home {...({ loaderData } as Route.ComponentProps)} />,
      },
    ],
    {
      initialEntries: ["/"],
      hydrationData: { loaderData: { home: loaderData } },
    }
  );
  return renderToString(<RouterProvider router={router} />);
}

function heroSection(html: string) {
  const hero = html.match(/<section[^>]*>.*?<\/section>/s)?.[0];
  if (!hero) throw new Error("The home page rendered no hero section");
  return hero;
}

describe("home page hero", () => {
  it("labels the call to action that opens the course catalogue 'Jetzt starten'", () => {
    const hero = heroSection(renderHome());
    const courseLinks = hero.match(/<a[^>]*href="\/courses"[^>]*>.*?<\/a>/gs);

    expect(courseLinks).toHaveLength(1);
    expect(courseLinks?.[0]).toContain("Jetzt starten");
  });

  it("no longer shows the old 'Browse Courses' label in the hero", () => {
    const hero = heroSection(renderHome());

    expect(hero).not.toContain("Browse Courses");
  });
});
