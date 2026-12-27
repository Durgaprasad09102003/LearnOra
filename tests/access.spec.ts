import { test, expect } from "@playwright/test";
import { assign, enroll, origin } from "./enroll";
import workshops from "../content/workshops.json";
test.use({ baseURL: origin, channel: "chrome" });
test("course access follows database grants throughout the session", async ({
  page,
  request,
}) => {
  const api = page.request;
  const zip = "/downloads/" + workshops[0].id + "-solution.zip";
  expect((await request.get(zip)).status()).toBe(403);
  const email = await enroll(api, []);
  expect(await (await api.get("/api/account")).json()).toMatchObject({
    role: "student",
    allowedCourses: [],
  });
  await page.goto("/courses/react/why-react");
  await expect(page.getByText("No courses assigned yet")).toBeVisible();
  const save = () =>
    api.post("/api/account", {
      headers: { origin },
      data: { action: "save", email, progress: { structure: "1" } },
    });
  expect((await save()).status()).toBe(403);
  await assign(email, ["html"]);
  await page.goto("/courses");
  await expect(page.locator(".course")).toHaveCount(1);
  await expect(page.locator(".course")).toHaveAttribute(
    "href",
    "/courses/html",
  );
  expect(await (await api.get("/courses")).text()).not.toContain(
    "Why React exists",
  );
  await page.goto("/courses/html/structure");
  await expect(
    page.getByRole("heading", { name: "Your first web page", exact: true }),
  ).toBeVisible();
  expect((await save()).status()).toBe(200);
  expect((await api.get(zip)).status()).toBe(403);
  await page.goto("/projects/todo");
  await expect(page).toHaveURL(origin + "/courses");
  await assign(email, []);
  expect((await save()).status()).toBe(403);
  expect((await (await api.get("/api/account")).json()).progress).toEqual({});
  await page.goto("/courses/html/structure");
  await expect(page).toHaveURL(origin + "/courses");
});
