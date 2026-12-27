import { grants, progressCourse } from "../../../lib/access";

import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
const derive = promisify(scrypt);
import { User, filter, connect } from "../../../lib/db";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const random = () => randomBytes(32).toString("hex");
const credentials = z.object({
  action: z.enum(["register", "login"]),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(128),
});
const changes = z.object({
  action: z.literal("save"),
  progress: z.record(
    z.string().refine((key) => progressCourse(key) !== undefined),
    z.string().max(50000),
  ),
});
const rates = new Map<string, number[]>();
const error = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });
export async function GET(r: NextRequest) {
  if (!r.cookies.has("learnora")) return NextResponse.json({});
  try {
    await connect();
    const user = await User.findOne(
      filter(r),
      "email progress allowedCourses role verified -_id",
    );
    if (!user) return NextResponse.json({});
    const allowedCourses = grants(user);
    const progress = Object.fromEntries(
      Object.entries(user.progress || {}).filter(([k]) => {
        const id = progressCourse(k);
        return id === null || (!!id && allowedCourses.includes(id));
      }),
    );
    return NextResponse.json(
      {
        email: user.email,
        role: user.role,
        verified: user.verified,
        allowedCourses,
        progress,
      },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch (cause) {
    console.error(
      cause instanceof Error
        ? cause.stack?.split("\n").slice(0, 3)
        : "Account error",
    );
    return error("Database unavailable", 503);
  }
}
export async function POST(r: NextRequest) {
  const origin = r.headers.get("origin");
  if (
    !origin ||
    new URL(origin).host !== r.headers.get("host") ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Invalid origin", 403);
  if (Number(r.headers.get("content-length")) > 1000000)
    return error("Request too large", 413);
  const body = await r.json().catch(() => null);
  if (!body) return error("Invalid data");
  try {
    await connect();
    if (body.action === "logout") {
      await User.updateOne(filter(r), { $unset: { session: 1, expires: 1 } });
      const res = NextResponse.json({});
      res.cookies.delete("learnora");
      return res;
    }
    if (body.action === "save") {
      const result = changes.safeParse(body);
      if (!result.success)
        return error(
          "Check your work size. Each field allows 50,000 characters.",
        );
      const required = [
        ...new Set(
          Object.keys(result.data.progress).map(progressCourse).filter(Boolean),
        ),
      ];
      const set = Object.fromEntries(
        Object.entries(result.data.progress).map(([key, v]) => [
          "progress." + key,
          v,
        ]),
      );
      const user = await User.findOneAndUpdate(
        {
          ...filter(r),
          email: String(body.email),
          ...(required.length
            ? {
                $or: [
                  { role: "admin" },
                  { allowedCourses: { $type: "array", $all: required } },
                ],
              }
            : {}),
        },
        { $set: set },
      );
      return user
        ? NextResponse.json({})
        : error("Refresh to check your session and course access.", 403);
    }
    const input = credentials.safeParse(body);
    if (!input.success)
      return error("Enter a valid email and a password of 10–128 characters.");
    const { action, email, password } = input.data;
    const now = Date.now();
    for (const [key, limit] of [
      ["global", 100],
      [email, 10],
    ] as const) {
      const recent = (rates.get(key) || []).filter((t) => t > now - 60000);
      if (recent.length >= limit) return error("Try again in one minute.", 429);
      rates.set(key, [...recent, now]);
    }
    for (const [key, t] of rates)
      if (t.at(-1)! < now - 60000) rates.delete(key);
    const existing = await User.findOne({ email });
    const salt = existing?.salt || random();
    const digest = (await derive(password, salt, 64)) as Buffer;
    const token = random(),
      session = hash(token),
      expires = new Date(now + 604800000);
    if (action === "register") {
      if (existing) return error("Unable to register. Try signing in.", 409);
      await User.create({
        allowedCourses: [],
        email,
        password: digest.toString("hex"),
        salt,
        session,
        expires,
      });
    } else {
      if (
        !existing ||
        existing.disabled ||
        !timingSafeEqual(digest, Buffer.from(existing.password, "hex"))
      )
        return error("Invalid email or password.", 401);
      await User.updateOne(
        { _id: existing._id },
        { $set: { session, expires } },
      );
    }
    const res = NextResponse.json({ email });
    res.cookies.set("learnora", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      expires,
    });
    return res;
  } catch (cause) {
    console.error(
      cause instanceof Error
        ? cause.stack?.split("\n").slice(0, 3)
        : "Account error",
    );
    return error("Account unavailable. Check MongoDB and try again.", 503);
  }
}
