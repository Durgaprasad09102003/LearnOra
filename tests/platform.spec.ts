import { enroll } from "./enroll";
import { test, expect } from "@playwright/test";
import mongoose from "mongoose";
import { randomUUID, createHash } from "node:crypto";
test.use({ channel: "chrome", baseURL: "http://127.0.0.1:3187" });
test("guided project, saved draft and dashboard", async ({ page }) => {
  await enroll(page.request);
  await page.goto("/projects/todo");
  await page.getByRole("button", { name: "Guided" }).click();
  await page.getByRole("button", { name: "Run", exact: true }).click();
  const frame = page.frameLocator("iframe");
  await frame.getByLabel("Task").fill("Revision");
  await frame.getByText("Add", { exact: true }).click();
  await expect(frame.getByText("Revision")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved to account")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Guided" }).click();
  await expect(page.getByText("Restore", { exact: true })).toBeVisible();
  await page.getByText("I tested my project").click();
  await page.goto("/dashboard");
  await expect(page.getByText("Projects finished").locator("..")).toContainText(
    "1",
  );
});
test("timed tests and resources", async ({ page }) => {
  await enroll(page.request);
  await page.goto("/assessments");
  await page.getByLabel("Course", { exact: true }).selectOption("0");
  await page.getByText("Start test").click();
  await page.getByLabel("ol", { exact: true }).check();
  await page.getByText("Submit answers").click();
  await expect(page.getByText(/Score 1\//)).toBeVisible();
  await page.goto("/tools");
  await page.getByLabel("Input").fill("{bad");
  await expect(page.locator("pre")).toContainText("SyntaxError");
  await page.getByText("Regex tester").click();
  await expect(page.locator("pre")).toContainText("42");
  await page.getByText("Markdown preview").click();
  await expect(page.locator("article h1")).toHaveText("Hello");
  await page.goto("/courses/nextjs/first-route");
  await expect(
    page.getByRole("link", { name: "Download page.tsx" }),
  ).toBeVisible();
});
test("server authorization, draft isolation, publication and password recovery", async ({
  page,
  request,
}) => {
  const uri =
    process.env.LEARNORA_TEST_URI || "mongodb://127.0.0.1:27017/learnora_test";
  if (!uri.endsWith("/learnora_test")) throw Error("Requires test database");
  await mongoose.connect(uri);
  const users = mongoose.connection.collection("learners");
  const entries = mongoose.connection.collection("entries");
  const email = randomUUID() + "@example.test",
    password = randomUUID(),
    title = randomUUID();
  const headers = { origin: "http://127.0.0.1:3187" };
  const post = (url: string, data: object) =>
    page.request.post("/api/" + url, { data, headers });
  try {
    expect(
      (await post("account", { action: "register", email, password })).status(),
    ).toBe(200);
    expect(
      (
        await post("library", { action: "delete", id: "a".repeat(24) })
      ).status(),
    ).toBe(403);
    await page.goto("/");
    await expect(page.getByText("My account", { exact: true })).toBeVisible();
    const dashboard = page
      .getByRole("navigation")
      .getByRole("link", { name: "Admin Dashboard" });
    await expect(dashboard).toHaveCount(0);
    await users.updateOne({ email }, { $set: { role: "admin" } });
    await page.reload();
    await dashboard.click();
    await expect(page).toHaveURL("http://127.0.0.1:3187/admin");
    await expect(page.getByText(/Student accounts/)).toBeVisible();
    const draft = {
      action: "save",
      kind: "Lesson",
      title,
      body: "Hello",
      category: "html",
      position: 0,
      published: false,
    };
    expect((await post("library", draft)).status()).toBe(200);
    expect(await (await request.get("/api/library")).text()).not.toContain(
      title,
    );
    const entry = await entries.findOne({ title });
    expect(
      (
        await post("library", {
          ...draft,
          id: String(entry!._id),
          published: true,
        })
      ).status(),
    ).toBe(200);
    expect(await (await request.get("/api/library")).text()).not.toContain(
      title,
    );
    expect(await (await page.request.get("/api/library")).text()).toContain(
      title,
    );
    const learnerEmail = await enroll(request, []);
    const learner = await users.findOne({ email: learnerEmail });
    const assignment = {
      action: "assign",
      id: String(learner!._id),
      allowedCourses: ["html"],
    };
    expect(
      (
        await request.post("/api/library", { headers, data: assignment })
      ).status(),
    ).toBe(403);
    expect(
      (
        await post("library", { ...assignment, allowedCourses: ["invalid"] })
      ).status(),
    ).toBe(400);
    expect((await post("library", assignment)).status()).toBe(200);
    expect(await (await request.get("/api/library")).text()).toContain(title);
    const token = randomUUID().replaceAll("-", "").repeat(2);
    await users.updateOne(
      { email },
      {
        $set: {
          recovery: createHash("sha256").update(token).digest("hex"),
          recoveryExpires: new Date(Date.now() + 60000),
        },
      },
    );
    const reset = { action: "reset", token, password: randomUUID() };
    expect((await post("mail", reset)).status()).toBe(200);
    expect((await post("mail", reset)).status()).toBe(400);
    expect((await page.request.get("/api/library?admin=1")).status()).toBe(403);
  } finally {
    await users.deleteOne({ email });
    await entries.deleteMany({ title });
    await mongoose.disconnect();
  }
});
