import { test, expect } from "@playwright/test";
import { createServer } from "node:net";
import { enroll, origin } from "./enroll";
test.use({ channel: "chrome", baseURL: origin });
test("verify email through a local SMTP inbox", async ({ page }) => {
  let mail = "";
  const server = createServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 localhost ready\r\n");
    let data = false,
      buffer = "";
    socket.on("data", (chunk) => {
      buffer += chunk;
      while (buffer.includes("\r\n")) {
        const i = buffer.indexOf("\r\n"),
          line = buffer.slice(0, i);
        buffer = buffer.slice(i + 2);
        if (data && line !== ".") {
          mail += line + "\n";
          continue;
        }
        if (line === "DATA") {
          data = true;
          socket.write("354 send message\r\n");
          continue;
        }
        if (line === "QUIT") {
          socket.end("221 bye\r\n");
          return;
        }
        data = false;
        socket.write("250 OK\r\n");
      }
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.on("error", reject);
    server.listen(25287, "127.0.0.1", resolve);
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/account");
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await enroll(page.request, ["react"]);
    await page.reload();
    await page.getByRole("link", { name: "Verify email" }).click();
    await page.goto(origin + "/verify#" + "a".repeat(64));
    await page.getByRole("button", { name: "Confirm email" }).click();
    await expect(page.getByText(/This link has expired/)).toBeVisible();
    await page.getByText("Send verification link").click();
    await expect(
      page.getByText("Check your inbox for the verification link.", {
        exact: true,
      }),
    ).toBeVisible();
    expect(mail).toContain("From: Learnora <learnora@example.test>");
    const url = mail
      .replaceAll("=\n", "")
      .match(/http:\/\/127\.0\.0\.1:3187\/verify#[a-f0-9]{64}/)?.[0];
    expect(url).toBeTruthy();
    await page.goto(url!);
    await page.getByRole("button", { name: "Confirm email" }).click();
    await expect(
      page.getByRole("heading", { name: "Email verified" }),
    ).toBeVisible();
    await page.getByText("Return to account").click();
    await expect(page.getByText("Email verified")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    expect(
      (
        await page.request.post("/api/mail", {
          headers: { origin },
          data: { action: "confirm", token: url!.split("#")[1] },
        })
      ).status(),
    ).toBe(400);
  } finally {
    server.close();
  }
});
