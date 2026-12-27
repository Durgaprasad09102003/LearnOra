import mongoose from "mongoose";
import { z } from "zod";
const Chat =
  mongoose.models.Chat ||
  mongoose.model(
    "Chat",
    new mongoose.Schema(
      { author: String, room: String, text: String },
      { timestamps: true },
    ),
  );
export async function handle({ user, method, body, reply, fail }) {
  if (method === "GET")
    return reply(
      (await Chat.find().sort({ _id: -1 }).limit(100).lean()).reverse(),
    );
  if (method === "POST") {
    const data = z
      .object({
        room: z.enum(["General", "Study"]),
        text: z.string().trim().min(1).max(500),
      })
      .parse(body);
    return reply(await Chat.create({ ...data, author: user }), 201);
  }
  return fail("Unsupported method", 405);
}
