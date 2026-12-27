import { test, expect } from "@playwright/test";
import { lessons, courses, modulesFor } from "../app/data";
import { preview } from "../app/preview";
import { existsSync } from "node:fs";
import { transformSync } from "esbuild";
import projects from "../content/projects.json";
test.use({ channel: "chrome" });
test("module coverage, quiz and exercise consistency", () => {
  expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  for (const [i, c] of courses.entries())
    for (const [j, m] of modulesFor(i).entries()) {
      const group = lessons.filter((l) => l.course === i && l.module === j + 1);
      expect(group.length, m).toBeGreaterThan(0);
      for (const l of group) {
        expect(
          existsSync(
            "content/" +
              c[0] +
              "/" +
              String(j + 1).padStart(2, "0") +
              "/" +
              l.id +
              ".mdx",
          ),
          l.id,
        ).toBe(true);
        expect(l.choices[l.correct], l.id).toBeTruthy();
        expect(l.code, l.id).toContain(l.replace);
        if (i >= 4)
          for (const source of [l.code, l.code.replace(l.replace, l.answer)])
            transformSync(source, { loader: i === 4 ? "tsx" : "js" });
      }
    }
});
test("browser lessons and guided examples run inside isolated frames", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("http://127.0.0.1:3187");
  const errors: string[] = [];
  let name = "";
  page.on("pageerror", (e) => errors.push(name + " " + e.message));
  for (const l of [
    ...lessons.filter((l) => l.course < 4),
    ...projects.map((p) => ({
      ...p,
      course: p.course === 3 ? 3 : 0,
      code: p.solution,
      replace: "",
      answer: "",
    })),
  ]) {
    name = l.id;
    for (const source of new Set([
      l.code,
      l.code.replace(l.replace, l.answer),
    ])) {
      const html = preview(
        l.course,
        source,
        l.course === 1 ? source : "",
        l.course === 1 ? '<div class="card">Inside the card</div>' : "",
        "",
        "http://127.0.0.1:3187",
      );
      await page.evaluate(
        (markup) =>
          new Promise<void>((resolve) => {
            document.querySelector("iframe")?.remove();
            const frame = document.createElement("iframe");
            frame.sandbox.add("allow-scripts", "allow-forms");
            frame.srcdoc = markup;
            frame.onload = () => resolve();
            document.body.appendChild(frame);
          }),
        html,
      );
      if (l.course === 3)
        await expect(
          page.frameLocator("iframe").locator("#root > *").first(),
          name,
        ).toBeAttached();
    }
  }
  expect(errors).toEqual([]);
});
