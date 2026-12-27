import mongoose from "mongoose";
import { z } from "zod";
import { randomBytes } from "node:crypto";
const Link =
  mongoose.models.ShortLink ||
  mongoose.model(
    "ShortLink",
    new mongoose.Schema(
      { owner: String, code: { type: String, unique: true }, target: String },
      { timestamps: true },
    ),
  );
export async function handle({ user, method, body, reply, fail }) {
  if (method === "GET")
    return reply(
      await Link.find({ owner: user }).sort({ createdAt: -1 }).lean(),
    );
  if (method === "DELETE") {
    const code = z
      .string()
      .regex(/^[a-f0-9]{10}$/)
      .parse(body?.code);
    const result = await Link.deleteOne({ code, owner: user });
    return result.deletedCount
      ? reply({ ok: true })
      : fail("No matching link", 404);
  }
  if (method !== "POST") return fail("Unsupported operation", 405);
  const raw = z.string().url().max(2000).parse(body?.target);
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password)
    return fail("Use a public HTTPS URL without credentials");
  await Link.init();
  const entry = await Link.create({
    owner: user,
    target: url.href,
    code: randomBytes(5).toString("hex"),
  });
  return reply(entry, 201);
}
