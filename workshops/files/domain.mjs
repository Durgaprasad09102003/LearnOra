import mongoose from "mongoose";
import { z } from "zod";
const Upload =
  mongoose.models.Upload ||
  mongoose.model(
    "Upload",
    new mongoose.Schema(
      { name: String, owner: String, text: String },
      { timestamps: true },
    ),
  );
export async function handle({ user, method, body, reply, fail }) {
  if (method === "GET")
    return reply(
      await Upload.find({ owner: user })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    );
  if (method === "DELETE") {
    const _id = z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .parse(body?.id);
    const result = await Upload.deleteOne({ _id, owner: user });
    return result.deletedCount ? reply({ ok: true }) : fail("Not found", 404);
  }
  if (method !== "POST") return fail("Unsupported operation", 405);
  // Keep text only. No submitted name ever becomes a filesystem path.
  const name = z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,60}\.txt$/i)
    .parse(body?.name);
  const text = z.string().min(1).max(8000).parse(body?.text);
  if (
    Buffer.byteLength(text) > 8000 ||
    Array.from(text).some((c) => c.charCodeAt(0) < 32 && !"\n\t\r".includes(c))
  )
    return fail("Maximum 8000 bytes of plain text");
  return reply(await Upload.create({ owner: user, text, name }), 201);
}
