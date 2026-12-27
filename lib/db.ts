import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
// Recompile stale development models so Mongoose cannot discard new token fields.
if (
  mongoose.models.Learner &&
  !mongoose.models.Learner.schema.path("verificationLinks")
)
  mongoose.deleteModel("Learner");
export const User =
  mongoose.models.Learner ||
  mongoose.model(
    "Learner",
    new mongoose.Schema(
      {
        email: { type: String, required: true, unique: true },
        role: { type: String, enum: ["admin", "student"], default: "student" },
        allowedCourses: { type: [String], default: [] },
        verified: Boolean,
        disabled: Boolean,
        recovery: String,
        recoveryExpires: Date,
        verification: String,
        verificationLinks: [{ _id: false, hash: String, expiresAt: Date }],
        verificationExpires: Date,
        salt: String,
        password: String,
        session: { type: String, index: true },
        expires: Date,
        progress: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
      { timestamps: true },
    ),
  );
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
export async function connect() {
  await mongoose.connect(process.env.MONGODB_URI!, {
    serverSelectionTimeoutMS: 3000,
  });
  await User.init();
}
export function filter(r: NextRequest) {
  return sessionFilter(r.cookies.get("learnora")?.value || "");
}
export function sessionFilter(token: string) {
  return {
    disabled: { $ne: true },
    session: hash(token),
    expires: { $gt: new Date() },
  };
}
