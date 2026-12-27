import mongoose from "mongoose";
import { z } from "zod";
import { project } from "./project.mjs";
const schema = new mongoose.Schema(
  {
    owner: { type: String, index: true },
    reference: String,
    lines: [{ sku: String, name: String, units: Number, price: Number }],
    total: Number,
    status: String,
  },
  { timestamps: true },
);
schema.index({ owner: 1, reference: 1 }, { unique: true });
const Order = mongoose.models.Order || mongoose.model("Order", schema);
export async function handle({ method, body, user, reply, fail }) {
  if (method === "GET")
    return reply(
      await Order.find({ owner: user }).sort({ createdAt: -1 }).lean(),
    );
  if (method === "POST") {
    const { reference, cart } = z
      .object({
        reference: z.uuid(),
        cart: z.record(z.string(), z.number().int().min(1).max(10)),
      })
      .parse(body);
    // Reprice on the server. Client amounts never determine the recorded total.
    const lines = [];
    for (const [sku, units] of Object.entries(cart)) {
      const item = project.catalog.find((p) => p.sku === sku);
      if (!item) return fail("Unknown product");
      lines.push({ ...item, units });
    }
    if (!lines.length) return fail("Empty cart");
    const total = lines.reduce((sum, l) => sum + l.units * l.price, 0);
    await Order.init();
    const order = await Order.findOneAndUpdate(
      { owner: user, reference },
      {
        $setOnInsert: {
          owner: user,
          reference,
          lines,
          total,
          status: "Placed",
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    return reply(order, 201);
  }
  if (method === "PATCH") {
    const result = await Order.updateOne(
      {
        _id: z
          .string()
          .regex(/^[a-f0-9]{24}$/)
          .parse(body?.id),
        owner: user,
        status: "Placed",
      },
      { $set: { status: "Cancelled" } },
    );
    return result.modifiedCount
      ? reply({ ok: true })
      : fail("Cannot cancel order", 409);
  }
  return fail("Unsupported method", 405);
}
