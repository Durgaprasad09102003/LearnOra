import mongoose from "mongoose";
import { z } from "zod";
const Ticket =
  mongoose.models.Ticket ||
  mongoose.model(
    "Ticket",
    new mongoose.Schema(
      { author: String, subject: String, done: Boolean },
      { timestamps: true },
    ),
  );
export async function handle({ user, method, body, reply, fail }) {
  const admin =
    process.env.ADMIN_ID ===
    String((await mongoose.model("WorkshopUser").findOne({ name: user }))._id);
  if (method === "GET")
    return reply({
      admin,
      tickets: await Ticket.find(admin ? {} : { author: user })
        .sort({ createdAt: -1 })
        .lean(),
    });
  if (method === "POST") {
    const subject = z.string().trim().min(3).max(500).parse(body?.subject);
    return reply(
      await Ticket.create({ author: user, subject, done: false }),
      201,
    );
  }
  if (!admin) return fail("Operator only", 403);
  if (method !== "PATCH") return fail("Unsupported method", 405);
  const { id, done } = z
    .object({ id: z.string().regex(/^[a-f0-9]{24}$/), done: z.boolean() })
    .parse(body);
  const result = await Ticket.updateOne({ _id: id }, { $set: { done } });
  return result.matchedCount ? reply({ ok: true }) : fail("Not found", 404);
}
