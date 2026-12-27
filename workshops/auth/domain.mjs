import mongoose from "mongoose";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
const derive = promisify(scrypt);
const recent = new Map();
export async function handle({ user, method, body, reply, fail }) {
  const Account = mongoose.model("WorkshopUser");
  const doc = await Account.findOne({ name: user });
  if (!doc) return fail("Unknown account", 401);
  if (method === "GET")
    return reply({
      name: doc.name,
      expires: doc.expires,
      created: doc.createdAt,
    });
  if (method !== "PATCH") return fail("Unsupported method", 405);
  const now = Date.now();
  if ((recent.get(user) || 0) > now)
    return fail("Wait a moment and retry", 429);
  recent.set(user, now + 1500);
  const password = z.string().min(10).max(128);
  const { current, next } = z
    .object({ current: password, next: password })
    .parse(body);
  const supplied = await derive(current, doc.salt, 64);
  if (!timingSafeEqual(supplied, Buffer.from(doc.hash, "hex")))
    return fail("Current password is incorrect", 403);
  if (current === next) return fail("Choose a new password");
  const salt = randomBytes(32).toString("hex");
  const hash = (await derive(next, salt, 64)).toString("hex");
  const result = await Account.updateOne(
    { _id: doc._id, hash: doc.hash },
    { $set: { salt, hash }, $unset: { session: 1, expires: 1 } },
  );
  return result.modifiedCount
    ? reply({ ok: true })
    : fail("Sign in again", 409);
}
