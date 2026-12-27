import mongoose from "mongoose";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { handle } from "./domain.mjs";
import { project } from "./project.mjs";

const random = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const derive = promisify(scrypt);
const cookie = "lab_" + project.id;
const login = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,30}$/),
  password: z.string().min(10).max(128),
});
const Account =
  mongoose.models.WorkshopUser ||
  mongoose.model(
    "WorkshopUser",
    new mongoose.Schema(
      {
        name: { type: String, required: true, unique: true },
        salt: String,
        hash: String,
        session: { type: String, index: true },
        expires: Date,
      },
      { timestamps: true },
    ),
  );
let until = 0,
  attempts = 0;
const reply = (value, status = 200, headers = {}) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
const fail = (message, status = 400) => reply({ error: message }, status);

// Both adapters supply a standard Web Request. Only the server reads the database URI.
export async function api(request) {
  try {
    const uri = process.env.MONGODB_URI;
    const origin = process.env.APP_URL;
    if (!uri || !origin) return fail("Configure .env before starting", 503);
    const { pathname } = new URL(request.url);
    const method = request.method;
    if (
      method !== "GET" &&
      (request.headers.get("origin") !== origin ||
        !request.headers.get("content-type")?.startsWith("application/json"))
    )
      return fail("Origin or content type rejected", 403);
    const raw = method === "GET" ? "" : await request.text();
    if (raw.length > 24000) return fail("Request too large", 413);
    const body = raw ? JSON.parse(raw) : {};
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    await Account.init();
    const token = request.headers
      .get("cookie")
      ?.split(/; */)
      .find((c) => c.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    const current = token
      ? await Account.findOne({
          session: digest(token),
          expires: { $gt: new Date() },
        })
      : null;
    const flags =
      "; HttpOnly; SameSite=Strict; Path=/api" +
      (origin.startsWith("https://") ? "; Secure" : "");
    if (method === "GET" && pathname === "/api/session")
      return reply({ name: current?.name || "" });
    if (method === "POST" && pathname === "/api/logout") {
      if (current)
        await Account.updateOne(
          { _id: current.id, session: digest(token) },
          { $unset: { session: 1, expires: 1 } },
        );
      return reply({ ok: true }, 200, {
        "Set-Cookie": cookie + "=; Max-Age=0" + flags,
      });
    }
    if (
      method === "POST" &&
      ["/api/register", "/api/login"].includes(pathname)
    ) {
      if (Date.now() > until) {
        until = Date.now() + 60000;
        attempts = 0;
      }
      if (++attempts > 40) return fail("Wait a minute and retry", 429);
      const { name, password } = login.parse(body);
      const old = await Account.findOne({ name });
      const salt = old?.salt || random();
      const key = await derive(password, salt, 64);
      const value = random(),
        session = digest(value),
        expires = new Date(Date.now() + 86400000);
      if (pathname === "/api/register") {
        if (old) return fail("Choose another name", 409);
        await Account.create({
          name,
          salt,
          hash: key.toString("hex"),
          session,
          expires,
        });
      } else {
        if (!old || !timingSafeEqual(key, Buffer.from(old.hash, "hex")))
          return fail("Incorrect credentials", 401);
        await Account.updateOne(
          { _id: old.id },
          { $set: { session, expires } },
        );
      }
      return reply({ name }, 200, {
        "Set-Cookie": cookie + "=" + value + "; Max-Age=86400" + flags,
      });
    }
    if (!current) return fail("Please sign in", 401);
    if (pathname !== "/api/items") return fail("Unknown route", 404);
    return await handle({ body, method, user: current.name, reply, fail });
  } catch (err) {
    if (err instanceof z.ZodError)
      return fail(err.issues[0].path.join(".") + " · " + err.issues[0].message);
    if (err instanceof SyntaxError) return fail("Malformed JSON");
    if (err.code === 11000) return fail("Already recorded", 409);
    return fail("Could not complete the operation. Check MongoDB.", 503);
  }
}
