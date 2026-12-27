import { enrollment } from "../../../lib/access";
import { courses } from "../../public-data";
import { User, filter, connect } from "../../../lib/db";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
const Entry =
  mongoose.models.Entry ||
  mongoose.model(
    "Entry",
    new mongoose.Schema(
      {
        kind: { type: String, required: true },
        title: { type: String, required: true },
        category: String,
        position: Number,
        body: String,
        published: { type: Boolean, index: true },
      },
      { timestamps: true },
    ),
  );
const id = z.string().regex(/^[a-f0-9]{24}$/);
const slug = z.string().refine((id) => courses.some((c) => c[0] === id));
const changes = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    id: id.optional(),
    kind: z.enum([
      "Course",
      "Module",
      "Lesson",
      "Project",
      "Question",
      "Assessment",
      "Resource",
      "Announcement",
    ]),
    title: z.string().trim().min(1).max(130),
    body: z.string().trim().min(1).max(50000),
    category: z.string().max(100),
    position: z.number().int().min(0).max(10000),
    published: z.boolean(),
  }),
  z.object({
    action: z.literal("assign"),
    id,
    allowedCourses: z.array(slug).max(courses.length),
  }),
  z.object({ action: z.literal("delete"), id }),
  z.object({ action: z.literal("suspend"), id, disabled: z.boolean() }),
]);
async function admin(r: NextRequest) {
  return !!(await User.exists({ ...filter(r), role: "admin" }));
}
const error = (status: number) =>
  NextResponse.json(
    {
      error:
        status === 403
          ? "Administrator access required"
          : status === 503
            ? "Database unavailable"
            : "Invalid change",
    },
    { status },
  );
export async function GET(r: NextRequest) {
  try {
    await connect();
    const all = r.nextUrl.searchParams.get("admin") === "1";
    if (all && !(await admin(r))) return error(403);
    const entries = await Entry.find(
      all
        ? {}
        : {
            published: true,
            $or: [
              { kind: "Announcement" },
              { category: { $in: (await enrollment()).allowed } },
            ],
          },
    )
      .sort({ category: 1, position: 1, title: 1 })
      .lean();
    const users = all
      ? await User.find({}, "email disabled role verified allowedCourses")
          .sort({ email: 1 })
          .lean()
      : [];
    return NextResponse.json(
      { entries, users },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch {
    return error(503);
  }
}
export async function POST(r: NextRequest) {
  const origin = r.headers.get("origin");
  if (
    !origin ||
    new URL(origin).host !== r.headers.get("host") ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return error(403);
  if (Number(r.headers.get("content-length")) > 300000) return error(413);
  try {
    await connect();
    if (!(await admin(r))) return error(403);
    const parsed = changes.safeParse(await r.json().catch(() => null));
    if (!parsed.success) return error(400);
    const v = parsed.data;
    if (v.action === "assign") {
      const result = await User.updateOne(
        { _id: v.id, role: "student" },
        { $set: { allowedCourses: [...new Set(v.allowedCourses)] } },
      );
      if (!result.matchedCount) return error(400);
    } else if (v.action === "suspend") {
      const result = await User.updateOne(
        { _id: v.id, role: { $ne: "admin" } },
        { $set: { disabled: v.disabled }, $unset: { session: 1, expires: 1 } },
      );
      if (!result.matchedCount) return error(400);
    } else if (v.action === "delete") {
      await Entry.deleteOne({ _id: v.id });
    } else {
      const { id, kind, title, category, position, body, published } = v;
      if (kind !== "Announcement" && !slug.safeParse(category).success)
        return error(400);
      const fields = { kind, title, category, position, body, published };
      if (id) await Entry.updateOne({ _id: id }, { $set: fields });
      else await Entry.create(fields);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return error(503);
  }
}
