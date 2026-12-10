import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import Home from "./home";
import { COUNTRIES, getCountryTierInfo } from "~/lib/ppp";

function renderHome() {
  const loaderData = {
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
        Component: () => (
          <Home
            {...({ loaderData } as unknown as Parameters<typeof Home>[0])}
          />
        ),
      },
    ],
    {
      initialEntries: ["/"],
      hydrationData: { loaderData: { home: loaderData } },
    }
  );
  return renderToString(<RouterProvider router={router} />);
}

describe("home page hero", () => {
  it("labels the call to action that opens the course catalogue 'Kurse entdecken'", () => {
    const html = renderHome();
    const heroLink =
      html.match(/<a[^>]*href="\/courses"[^>]*>(.*?)<\/a>/g) ?? [];

    expect(heroLink.some((link) => link.includes("Kurse entdecken"))).toBe(
      true
    );
    expect(html).not.toContain("Browse Courses");
  });
});
