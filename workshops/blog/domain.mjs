import mongoose from "mongoose";
import { z } from "zod";
const Post =
  mongoose.models.Article ||
  mongoose.model(
    "Article",
    new mongoose.Schema(
      { author: String, title: String, text: String, published: Boolean },
      { timestamps: true },
    ),
  );
export async function handle({ method, user, body, reply, fail }) {
  if (method === "GET")
    return reply(
      await Post.find({ $or: [{ published: true }, { author: user }] })
        .sort({ updatedAt: -1 })
        .lean(),
    );
  const fields = z.object({
    title: z.string().trim().min(1).max(120),
    text: z.string().trim().min(1).max(6000),
    published: z.boolean(),
  });
  if (method === "POST")
    return reply(
      await Post.create({ ...fields.parse(body), author: user }),
      201,
    );
  const query = {
    author: user,
    _id: z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .parse(body?.id),
  };
  if (method === "PATCH") {
    const saved = await Post.findOneAndUpdate(
      query,
      { $set: fields.parse(body) },
      { returnDocument: "after" },
    );
    return saved ? reply(saved) : fail("Article missing", 404);
  }
  if (method !== "DELETE") return fail("Unsupported method", 405);
  return (await Post.deleteOne(query)).deletedCount
    ? reply({ ok: true })
    : fail("Article missing", 404);
}
