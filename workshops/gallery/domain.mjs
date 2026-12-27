import mongoose from "mongoose";
import { z } from "zod";
const Art =
  mongoose.models.Art ||
  mongoose.model(
    "Art",
    new mongoose.Schema(
      { owner: String, title: String, sky: String, sun: String, star: Boolean },
      { timestamps: true },
    ),
  );
export async function handle({ user, method, body, reply, fail }) {
  if (method === "GET")
    return reply(
      await Art.find({ owner: user }).sort({ createdAt: -1 }).lean(),
    );
  if (method === "POST") {
    const color = z.string().regex(/^#[a-f0-9]{6}$/i);
    const fields = z
      .object({
        title: z.string().trim().min(1).max(80),
        sky: color,
        sun: color,
      })
      .parse(body);
    return reply(
      await Art.create({ ...fields, owner: user, star: false }),
      201,
    );
  }
  const _id = z
    .string()
    .regex(/^[a-f0-9]{24}$/)
    .parse(body?.id);
  const query = { _id, owner: user };
  if (method === "PATCH") {
    const result = await Art.updateOne(query, {
      $set: { star: z.boolean().parse(body.star) },
    });
    return result.matchedCount
      ? reply({ ok: true })
      : fail("Unknown image", 404);
  }
  if (method !== "DELETE") return fail("Unknown operation", 405);
  const result = await Art.deleteOne(query);
  return result.deletedCount ? reply({ ok: true }) : fail("Unknown image", 404);
}
