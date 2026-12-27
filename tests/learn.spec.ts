import { enroll } from "./enroll";
import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
const base = "http://127.0.0.1:3187";
for (const width of [1440, 390])
  test("learning flow " + width, async ({ page }) => {
    await enroll(page.request);
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base);
    await expect(page.locator(".course")).toHaveCount(6);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({ path: "home" + width + ".png" });
    await page.locator(".course").nth(3).click();
    await page.getByText("Why React exists").click();
    await page.getByText("Only the booked count").click();
    await expect(
      page.getByRole("status").filter({ hasText: "Correct" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Mark complete" }).click();
    await page.getByRole("button", { name: "Bookmark", exact: true }).click();
    await page.reload();
    await expect(page.getByText("Completed · Undo")).toBeVisible();
    await page.goto(base + "/bookmarks");
    await expect(page.getByText("Why React exists")).toBeVisible();
    await page.goto(base + "/playground");
    for (const [i, result] of [
      "Lime water",
      "Inside the card",
      "36",
      "Booked: 0",
    ].entries()) {
      await page.locator("select").selectOption(String(i));
      await expect(page.locator(".monaco-editor").first()).toBeVisible({
        timeout: 10000,
      });
      await page.getByRole("button", { name: "Run", exact: true }).click();
      const frame = page.frameLocator("iframe");
      await expect(frame.locator("body")).toContainText(result);
      if (i === 3) {
        await frame.getByRole("button").click();
        await expect(frame.getByRole("button")).toHaveText("Booked: 1");
      }
      expect(
        await page
          .locator("iframe")
          .evaluate((e) => (e as HTMLIFrameElement).contentDocument === null),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });
