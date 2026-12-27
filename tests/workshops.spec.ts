import { enroll } from "./enroll";
import { sep } from "node:path";
import { test, expect } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { resolve, dirname } from "node:path";
import { mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { transformSync } from "esbuild";
import workshops from "../content/workshops.json";
test.use({ channel: "chrome", baseURL: "http://127.0.0.1:3187" });
test.describe.configure({ mode: "serial" });
test("every full-stack project links both source archives", async ({
  page,
}) => {
  await enroll(page.request);
  await page.goto("/projects");
  await page.getByLabel("Filter projects").selectOption("5");
  await expect(page.locator(".course")).toHaveCount(
    workshops.filter((x) => x.course === 5).length,
  );
  for (const p of workshops) {
    const html = await (await page.request.get("/projects/" + p.id)).text();
    expect(html).toContain("/downloads/" + p.id + "-starter.zip");
    for (const kind of ["starter", "solution"]) {
      const res = await page.request.get(
        "/downloads/" + p.id + "-" + kind + ".zip",
      );
      expect(res.status()).toBe(200);
      const files = unzipSync(await res.body());
      expect(strFromU8(files[".env.example"])).toContain(
        "learnora_lab_" + p.id.replaceAll("-", "_"),
      );
      expect(files[".env"]).toBeUndefined();
      for (const [name, source] of Object.entries(files))
        if (/\.m?jsx?$/.test(name))
          transformSync(strFromU8(source), { loader: "jsx" });
    }
  }
  await page.goto("/projects/store");
  await page.getByRole("button", { name: "Guided" }).click();
  await expect(page.getByText("Download solution ZIP")).toHaveAttribute(
    "href",
    "/downloads/store-solution.zip",
  );
});
for (const id of [
  "students",
  "shortlist",
  "store",
  "academy",
  "community",
  "room-chat",
  "mern-auth-lab",
  "next-notes",
]) {
  test("extracted application " + id, async ({ page }) => {
    await enroll(page.request);
    test.setTimeout(150000);
    const parent = resolve("workshops/.runs");
    mkdirSync(parent, { recursive: true });
    const cwd = mkdtempSync(resolve(parent, id + "-"));
    const files = unzipSync(
      await (
        await page.request.get("/downloads/" + id + "-solution.zip")
      ).body(),
    );
    for (const [name, content] of Object.entries(files)) {
      const path = resolve(cwd, name);
      if (!path.startsWith(cwd + sep)) throw Error("Path outside archive");
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
    const port = id === "next-notes" ? 4311 : 4310;
    const origin = "http://127.0.0.1:" + port;
    const uri =
      process.env.LEARNORA_TEST_URI ||
      "mongodb://127.0.0.1:27017/learnora_test";
    if (!uri.endsWith("/learnora_test")) throw Error("Test database required");
    const env = {
      ...process.env,
      PORT: String(port),
      APP_URL: origin,
      MONGODB_URI: uri,
      NEXT_TELEMETRY_DISABLED: "1",
    };
    const server = spawn(
      process.execPath,
      id === "next-notes"
        ? [
            resolve("node_modules/next/dist/bin/next"),
            "dev",
            "--webpack",
            "-H",
            "127.0.0.1",
            "-p",
            String(port),
          ]
        : ["server.mjs"],
      { cwd, env, windowsHide: true, stdio: "inherit" },
    );
    try {
      await expect
        .poll(
          async () => {
            if (server.exitCode != null) throw Error("Lab server exited");
            try {
              return (await fetch(origin)).status;
            } catch {
              return 0;
            }
          },
          { timeout: 90000, intervals: [500, 1000] },
        )
        .toBe(200);
      const sessions: string[] = [];
      const credentials: { name: string; password: string }[] = [];
      const username = () => randomUUID().slice(0, 8);
      async function openAccount() {
        const account = { name: username(), password: randomUUID() };
        credentials.push(account);
        const r = await fetch(origin + "/api/register", {
          method: "POST",
          headers: { origin, "Content-Type": "application/json" },
          body: JSON.stringify(account),
        });
        expect(r.status).toBe(200);
        const cookie = r.headers.get("set-cookie")!.split(";")[0];
        sessions.push(cookie);
        return async (method = "GET", body?: object, status = 200) => {
          const response = await fetch(origin + "/api/items", {
            method,
            headers: { cookie, origin, "Content-Type": "application/json" },
            body: body ? JSON.stringify(body) : undefined,
          });
          const data = await response.json();
          expect(response.status, JSON.stringify(data)).toBe(status);
          return data;
        };
      }
      const a = await openAccount(),
        b = await openAccount();
      if (id === "students" || id === "next-notes") {
        const fields =
          id === "students"
            ? {
                field0: "Mia",
                field1: "mia@example.test",
                field2: "Stacks",
                field3: "Active",
              }
            : { field0: "Mia", field1: "Personal", field2: "Test" };
        const item = await a("POST", fields, 201);
        expect(await b()).toHaveLength(0);
        await b("DELETE", { id: item._id }, 404);
        await a("PATCH", {
          id: item._id,
          fields: { ...fields, field0: "Changed" },
        });
        expect((await a())[0].fields.field0).toBe("Changed");
        await a("DELETE", { id: item._id });
        if (id === "students") {
          await page.goto(origin);
          await page.getByLabel("Username").fill(username());
          await page.getByLabel("Password").fill(randomUUID());
          await page.getByText("Register", { exact: true }).click();
          await expect(page.getByText("New student")).toBeVisible();
        }
      } else if (id === "shortlist") {
        const job = await a(
          "POST",
          { title: "Tutor", location: "Remote", description: "Lead a cohort" },
          201,
        );
        await b("PATCH", { id: job._id, letter: "Private cover letter" });
        const c = await openAccount();
        expect(JSON.stringify(await c())).not.toContain("Private cover letter");
        expect(JSON.stringify(await a())).toContain("Private cover letter");
        await a("PATCH", { id: job._id, action: "close" });
        await c("PATCH", { id: job._id, letter: "New application" }, 409);
      } else if (id === "store") {
        const body = { reference: randomUUID(), cart: { n: 2 }, total: 1 };
        const order = await a("POST", body, 201);
        expect(order.total).toBe(24000);
        await a("POST", body, 201);
        expect(await a()).toHaveLength(1);
        await b("PATCH", { id: order._id }, 409);
        await a("PATCH", { id: order._id });
      } else if (id === "room-chat") {
        const controller = new AbortController();
        try {
          const r = await fetch(origin + "/api/events", {
            headers: { cookie: sessions[1] },
            signal: controller.signal,
          });
          expect(r.status).toBe(200);
          const read = r.body!.getReader().read();
          await a("POST", { room: "Study", text: "live" }, 201);
          expect(new TextDecoder().decode((await read).value)).toContain(
            "changed",
          );
          expect((await b()).at(-1).text).toBe("live");
        } finally {
          controller.abort();
        }
      } else if (id === "mern-auth-lab") {
        const next = randomUUID();
        await a("PATCH", { current: credentials[0].password, next });
        await a("GET", undefined, 401);
        const r = await fetch(origin + "/api/login", {
          method: "POST",
          headers: { origin, "Content-Type": "application/json" },
          body: JSON.stringify({ name: credentials[0].name, password: next }),
        });
        expect(r.status).toBe(200);
      } else if (id === "academy") {
        const title = randomUUID();
        await a(
          "POST",
          {
            title,
            body: "Choose the right term",
            question: "Which?",
            answer: "Private key",
          },
          201,
        );
        const unit = (await b()).find(
          (u: { title: string }) => u.title === title,
        );
        expect(unit.answer).toBeUndefined();
        await b("PATCH", { id: unit._id, answer: "wrong" }, 400);
        for (let i = 0; i < 2; i++)
          await b("PATCH", { id: unit._id, answer: "Private key" });
        expect(
          (await a()).find((u: { title: string }) => u.title === title).count,
        ).toBe(1);
      } else {
        const message = await a(
          "POST",
          { channel: "React", text: "Hello" },
          201,
        );
        await b("DELETE", { id: message._id }, 403);
        for (let i = 0; i < 2; i++)
          await b("PATCH", { id: message._id, action: "like" });
        expect((await a())[0].likes).toHaveLength(1);
        await a("DELETE", { id: message._id });
      }
    } finally {
      server.kill("SIGTERM");
      if (server.exitCode === null)
        await new Promise<void>((r) => {
          server.once("exit", () => r());
          setTimeout(r, 3000);
        });
    }
  });
}
