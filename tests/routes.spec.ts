import { test, expect } from "@playwright/test";
import { enroll, origin } from "./enroll";
import { courses, lessons, path } from "../app/data";
import projects from "../content/projects.json";
import workshops from "../content/workshops.json";

test("all assigned course, lesson and project pages render", async ({
  request,
}) => {
  test.setTimeout(180000);
  await enroll(request);
  const urls = [
    ...courses.map(([slug]) => "/courses/" + slug),
    ...lessons.map(path),
    ...[...projects, ...workshops].map(({ id }) => "/projects/" + id),
  ];
  for (const url of urls) {
    const response = await request.get(origin + url, { maxRedirects: 0 });
    expect.soft(response.status(), url).toBe(200);
    const html = await response.text();
    expect
      .soft(/<h1[ >]/.test(html) && !html.includes("NEXT_REDIRECT"), url)
      .toBe(true);
    await response.dispose();
  }
});
