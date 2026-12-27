import mongoose from "mongoose";
import { z } from "zod";
import { project } from "./project.mjs";
const Message =
  mongoose.models.Message ||
  mongoose.model(
    "Message",
    new mongoose.Schema(
      {
        author: String,
        text: String,
        channel: String,
        likes: [String],
        comments: [{ author: String, text: String }],
      },
      { timestamps: true },
    ),
  );
const text = z.string().trim().min(1).max(1200);
const channel = z.enum(["General", "React", "Careers"]);
export async function handle({ method, user, body, reply, fail }) {
  if (method === "GET")
    return reply(
      await Message.find().sort({ createdAt: -1 }).limit(100).lean(),
    );
  if (method === "POST")
    return reply(
      await Message.create({
        author: user,
        text: text.parse(body?.text),
        channel: channel.parse(body.channel),
      }),
      201,
    );
  const _id = z
    .string()
    .regex(/^[a-f0-9]{24}$/)
    .parse(body?.id);
  if (method === "DELETE") {
    const result = await Message.deleteOne({ _id, author: user });
    return result.deletedCount
      ? reply({ ok: true })
      : fail("Only the author can remove a message", 403);
  }
  if (method !== "PATCH") return fail("Unsupported method", 405);
  // Each action translates to a single atomic update. Never accept a database operator from a client.
  const action = z.enum(["like", "unlike", "comment"]).parse(body.action);
  const update =
    action === "like"
      ? { $addToSet: { likes: user } }
      : action === "unlike"
        ? { $pull: { likes: user } }
        : {
            $push: { comments: { author: user, text: text.parse(body.text) } },
          };
  const record = await Message.findByIdAndUpdate(_id, update, {
    returnDocument: "after",
  });
  return record ? reply(record) : fail("Missing message", 404);
}
