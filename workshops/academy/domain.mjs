import mongoose from "mongoose";
import { z } from "zod";
const Lesson =
  mongoose.models.Unit ||
  mongoose.model(
    "Unit",
    new mongoose.Schema(
      {
        owner: String,
        title: String,
        body: String,
        question: String,
        answer: String,
        passed: [String],
      },
      { timestamps: true },
    ),
  );
export async function handle({ method, user, body, reply, fail }) {
  if (method === "GET") {
    const units = await Lesson.find().sort({ createdAt: 1 }).lean();
    return reply(
      units.map(({ answer, passed, ...u }) => ({
        ...u,
        complete: passed.includes(user),
        count: u.owner === user ? passed.length : undefined,
      })),
    );
  }
  if (method === "POST") {
    const text = z.string().trim().min(1);
    const fields = z
      .object({
        title: text.max(90),
        body: text.max(4000),
        question: text.max(250),
        answer: text.max(100),
      })
      .parse(body);
    await Lesson.create({ ...fields, owner: user });
    return reply({ ok: true }, 201);
  }
  const _id = z
    .string()
    .regex(/^[a-f0-9]{24}$/)
    .parse(body?.id);
  if (method === "DELETE") {
    const result = await Lesson.deleteOne({ _id, owner: user });
    return result.deletedCount
      ? reply({ ok: true })
      : fail("Owner required", 403);
  }
  if (method !== "PATCH") return fail("Unknown action", 405);
  const unit = await Lesson.findById(_id);
  if (!unit) return fail("Lesson unavailable", 404);
  const answer = z.string().trim().min(1).max(100).parse(body.answer);
  if (answer.toLowerCase() !== unit.answer.toLowerCase())
    return fail("Try again. Review the lesson first.");
  // One learner counts only once, even if they submit again.
  await Lesson.updateOne({ _id }, { $addToSet: { passed: user } });
  return reply({ ok: true });
}
