import { enroll } from "./enroll";
import { test, expect } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { projectZip } from "../app/export";
import { transformSync } from "esbuild";
import projects from "../content/projects.json";
test.use({ channel: "chrome", baseURL: "http://127.0.0.1:3187" });
test("exported browser projects and Telugu explanation", async ({ page }) => {
  await enroll(page.request);
  for (const p of projects) {
    const react = p.course === 3;
    const zip = unzipSync(
      projectZip(
        {
          "index.html": react ? "" : p.solution,
          "App.jsx": p.solution,
          "helpers.js": "",
          "style.css": "",
        },
        react ? 3 : 0,
      ),
    );
    expect(strFromU8(zip["index.html"])).toContain("style.css");
    if (react) transformSync(strFromU8(zip["App.jsx"]), { loader: "jsx" });
  }
  await page.goto("/courses/react/context");
  await page.locator('details[lang="te"] summary').click();
  await expect(page.locator('details[lang="te"] p')).toBeVisible();
  await page.goto("/projects");
  await page
    .getByRole("combobox", { name: "Filter projects" })
    .selectOption("3");
  await expect(page.locator(".course")).toHaveCount(25);
  await page
    .getByRole("combobox", { name: "Project size" })
    .selectOption("Major");
  await expect(page.locator(".course")).toHaveCount(5);
  const school = projects.find((p) => p.id === "campus-html")!;
  const pages = unzipSync(
    projectZip(
      { "index.html": school.solution, "style.css": "", "helpers.js": "" },
      0,
      true,
    ),
  );
  expect(strFromU8(pages["index.html"])).toContain('href="lesson.html"');
  expect(strFromU8(pages["lesson.html"])).toContain('href="review.html"');
  expect(strFromU8(pages["review.html"])).toContain("Check your answer");
});
