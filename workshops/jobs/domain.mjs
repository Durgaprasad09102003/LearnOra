import mongoose from "mongoose";
import { z } from "zod";
const Job =
  mongoose.models.Job ||
  mongoose.model(
    "Job",
    new mongoose.Schema(
      {
        owner: String,
        title: String,
        location: String,
        description: String,
        closed: Boolean,
        candidates: [{ name: String, letter: String }],
      },
      { timestamps: true },
    ),
  );
const id = z.string().regex(/^[a-f0-9]{24}$/);
export async function handle({ user, method, body, reply, fail }) {
  if (method === "GET") {
    const jobs = await Job.find().sort({ createdAt: -1 }).lean();
    // Owners review all letters. An applicant can only read their own.
    return reply(
      jobs.map((j) => ({
        ...j,
        candidates:
          j.owner === user
            ? j.candidates
            : j.candidates.filter((c) => c.name === user),
      })),
    );
  }
  if (method === "POST") {
    const field = z.string().trim().min(2).max(90);
    const details = z
      .object({
        title: field,
        location: field,
        description: z.string().trim().min(5).max(1500),
      })
      .parse(body);
    return reply(
      await Job.create({ ...details, owner: user, closed: false }),
      201,
    );
  }
  if (method !== "PATCH") return fail("Unsupported method", 405);
  const _id = id.parse(body?.id);
  if (body.action === "close") {
    const r = await Job.updateOne(
      { _id, owner: user, closed: false },
      { $set: { closed: true } },
    );
    return r.modifiedCount
      ? reply({ ok: true })
      : fail("Owner permission required", 403);
  }
  const letter = z.string().trim().min(5).max(1500).parse(body.letter);
  const r = await Job.updateOne(
    {
      _id,
      owner: { $ne: user },
      closed: false,
      "candidates.name": { $ne: user },
    },
    { $push: { candidates: { name: user, letter } } },
  );
  return r.modifiedCount
    ? reply({ ok: true })
    : fail("This position is closed or you already applied", 409);
}
