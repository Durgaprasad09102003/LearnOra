import { enroll } from "./enroll";
import { test, expect } from "@playwright/test";
import { lessons } from "../app/data";
test.use({ channel: "chrome", baseURL: "http://127.0.0.1:3187" });
test("practice scoring and certificate eligibility", async ({ page }) => {
  const email = await enroll(page.request);
  await page.goto("/drills");
  for (const item of ["city", "alerts"])
    await page.getByLabel(item, { exact: true }).check();
  await page.getByText("Check answer").click();
  await expect(page.getByText(/Correct\. A named/)).toBeVisible();
  await page.getByText("Next question").click();
  await page.getByLabel("True", { exact: true }).check();
  await page.getByText("Check answer").click();
  await expect(page.getByText(/Review this answer/)).toBeVisible();
  await page.goto("/certificates");
  await expect(page.getByText("Still to finish")).toBeVisible();
  const data = Object.fromEntries(
    lessons
      .filter((l) => l.course === 0)
      .flatMap((l) => [
        [l.id, String(Date.now())],
        ["quiz" + l.id, String(l.correct)],
      ]),
  );
  expect(
    (
      await page.request.post("/api/account", {
        headers: { origin: "http://127.0.0.1:3187" },
        data: { action: "save", email, progress: data },
      })
    ).status(),
  ).toBe(200);
  await page.reload();
  await expect(page.getByText("Certificate of practice")).toBeVisible();
  await page.getByLabel("Certificate course").selectOption("1");
  await expect(page.getByText("Still to finish")).toBeVisible();
});
