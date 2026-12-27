import { assign } from "./enroll";
import { test, expect } from "@playwright/test";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
test.use({ channel: "chrome" });
test("account isolation and guest import", async ({ page }) => {
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  const base = "http://127.0.0.1:3187";
  try {
    await page.goto(base + "/account");
    await page.evaluate(
      () => (localStorage.learnora = JSON.stringify({ structure: "1" })),
    );
    await page.getByText("Create account").click();
    async function credentials() {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: false }).fill(password);
    }
    await credentials();
    await page.getByRole("button", { name: "Register" }).click();
    await expect(
      page.getByRole("heading", { name: email, exact: true }),
    ).toBeVisible();
    await assign(email, ["html"]);
    await page.reload();
    await page.getByText("Import guest work").click();
    await expect(page.getByText("Saved to account")).toBeVisible();
    await page.getByText("Sign out").click();
    await expect(page.getByText("Create account")).toBeVisible();
    await page.evaluate(() => localStorage.clear());
    await credentials();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: email, exact: true }),
    ).toBeVisible();
    await page.goto(base + "/progress");
    await expect(page.getByText(/1 of \d+ published/)).toBeVisible();
  } finally {
    await mongoose.connect(
      process.env.LEARNORA_TEST_URI ||
        "mongodb://127.0.0.1:27017/learnora_test",
    );
    await mongoose.connection.collection("learners").deleteOne({ email });
    await mongoose.disconnect();
  }
});
