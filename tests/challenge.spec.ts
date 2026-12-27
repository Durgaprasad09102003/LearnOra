import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("JavaScript runner checks outputs and stops unbounded code", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3187/challenges");
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 15000,
  });
  const run = page.getByText("Run tests", { exact: true });
  await run.click();
  await expect(page.getByText("2 of 4 passed")).toBeVisible();
  async function replace(source: string) {
    await page.locator(".monaco-editor .view-lines").first().click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText(source);
    await run.click();
  }
  await replace("function solve(x){return x>=100?0:10}");
  await expect(page.getByText("4 of 4 passed")).toBeVisible();
  await replace("function solve(x){while(true){}}");
  await expect(page.getByText(/Time limit reached/)).toBeVisible();
});
