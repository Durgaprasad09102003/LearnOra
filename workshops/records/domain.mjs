import mongoose from "mongoose";
import { z } from "zod";
import { project } from "./project.mjs";
const Record =
  mongoose.models.LabRecord ||
  mongoose.model(
    "LabRecord",
    new mongoose.Schema(
      {
        owner: { type: String, required: true, index: true },
        fields: mongoose.Schema.Types.Mixed,
      },
      { timestamps: true },
    ),
  );
const id = z.string().regex(/^[a-f0-9]{24}$/);
// Select validation rules from the contract shipped with this project.
function validator(field) {
  if (field.options) return z.enum(field.options);
  const text = z
    .string()
    .trim()
    .min(1)
    .max(field.type === "textarea" ? 6000 : 160);
  if (field.type === "email") return text.email();
  if (field.type === "number")
    return z.coerce
      .number()
      .positive()
      .max(1000000)
      .refine(
        (n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001,
        "Use up to two decimal places",
      );
  if (field.type === "date") return z.iso.date();
  return text;
}
const schema = z
  .object(Object.fromEntries(project.fields.map((f) => [f.key, validator(f)])))
  .strict();
export async function handle({ method, user, body, reply, fail }) {
  // Use the authenticated identity in every query, including edits and deletes.
  if (method === "GET")
    return reply(
      await Record.find({ owner: user }).sort({ updatedAt: -1 }).lean(),
    );
  if (method === "POST") {
    const fields = schema.parse(body);
    return reply(await Record.create({ owner: user, fields }), 201);
  }
  const query = { owner: user, _id: id.parse(body?.id) };
  if (method === "DELETE") {
    const result = await Record.deleteOne(query);
    return result.deletedCount
      ? reply({ ok: true })
      : fail("Item missing", 404);
  }
  if (method === "PATCH") {
    const fields = schema.parse(body.fields);
    const saved = await Record.findOneAndUpdate(
      query,
      { $set: { fields } },
      { returnDocument: "after" },
    );
    return saved ? reply(saved) : fail("Item missing", 404);
  }
  return fail("Unsupported method", 405);
}
