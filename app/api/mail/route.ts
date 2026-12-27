import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, scrypt } from "node:crypto";
import { promisify } from "node:util";
import nodemailer from "nodemailer";
import { z } from "zod";
import { connect, User, filter } from "../../../lib/db";
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const random = () => randomBytes(32).toString("hex");
const email = z.string().trim().toLowerCase().email().max(254);
const token = z.string().regex(/^[a-f0-9]{64}$/);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("forgot"), email }),
  z.object({ action: z.literal("verify") }),
  z.object({ action: z.literal("confirm"), token }),
  z.object({
    action: z.literal("reset"),
    token,
    password: z.string().min(10).max(128),
  }),
  z.object({
    action: z.literal("contact"),
    email,
    message: z.string().trim().min(5).max(3000),
  }),
]);
const error = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });
const ok = (message: string) => NextResponse.json({ message });
let calls: number[] = [];
const sent = new Map<string, number>();
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    new URL(origin).host !== request.headers.get("host") ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return error("Invalid origin", 403);
  if (Number(request.headers.get("content-length")) > 20000)
    return error("Message too large");
  const now = Date.now();
  calls = calls.filter((t) => t > now - 60000);
  if (calls.length >= 25) return error("Try again in one minute.", 429);
  calls.push(now);
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success)
    return error("Check your details or request a new link.");
  const body = result.data;
  let pending = "";
  try {
    await connect();
    if (body.action === "confirm") {
      const hash = digest(body.token),
        now = new Date();
      const saved = await User.updateOne(
        {
          disabled: { $ne: true },
          verified: { $ne: true },
          $or: [
            { verification: hash, verificationExpires: { $gt: now } },
            {
              verificationLinks: {
                $elemMatch: { hash, expiresAt: { $gt: now } },
              },
            },
          ],
        },
        {
          $set: { verified: true },
          $unset: {
            verification: 1,
            verificationExpires: 1,
            verificationLinks: 1,
          },
        },
      );
      if (saved.matchedCount) return ok("Email verified.");
      return NextResponse.json(
        {
          invalidLink: true,
          error:
            "This link has expired, was already used, or is no longer available.",
        },
        { status: 400 },
      );
    }
    if (body.action === "reset") {
      const key = "recovery";
      const query = {
        [key]: digest(body.token),
        [key + "Expires"]: { $gt: new Date() },
        disabled: { $ne: true },
      };
      const invalid = () =>
        error("The link is invalid or expired. Request another.");
      if (!(await User.exists(query))) return invalid();
      const salt = random();
      const update = {
        salt,
        password: (
          (await promisify(scrypt)(body.password, salt, 64)) as Buffer
        ).toString("hex"),
      };
      const saved = await User.updateOne(query, {
        $set: update,
        $unset: {
          [key]: 1,
          [key + "Expires"]: 1,
          session: 1,
          expires: 1,
        },
      });
      return saved.matchedCount
        ? ok("Password changed. Sign in again.")
        : invalid();
    }
    const { SMTP_URL, MAIL_FROM, APP_URL, CONTACT_EMAIL } = process.env;
    if (
      !SMTP_URL ||
      !MAIL_FROM ||
      !APP_URL ||
      (body.action === "contact" && !CONTACT_EMAIL)
    )
      return error(
        "Email delivery is not configured. The administrator must set SMTP_URL, MAIL_FROM, APP_URL and CONTACT_EMAIL.",
        503,
      );
    const from = { name: "Learnora", address: MAIL_FROM };
    const transport = nodemailer.createTransport(SMTP_URL);
    if (body.action === "contact") {
      await transport.sendMail({
        from,
        to: CONTACT_EMAIL,
        replyTo: body.email,
        subject: "Learnora support request",
        text: body.message,
      });
      return ok("Message sent.");
    }
    const reset = body.action === "forgot";
    const user = await User.findOne(
      body.action === "forgot"
        ? { email: body.email, disabled: { $ne: true } }
        : filter(request),
    );
    const notice = reset
      ? "If an account exists, check your inbox."
      : "Check your inbox for the verification link.";
    if (!user)
      return reset
        ? ok(notice)
        : error("Sign in before requesting verification.", 401);
    for (const [k, t] of sent) if (t < now - 60000) sent.delete(k);
    if (!reset && user.verified) return ok("Email already verified.");
    const rateKey = body.action + ":" + user.email;
    if (sent.has(rateKey))
      return reset
        ? ok(notice)
        : error("Please wait one minute before requesting another link.", 429);
    pending = rateKey;
    sent.set(rateKey, now);
    const raw = random(),
      hash = digest(raw),
      expiresAt = new Date(now + 1800000);
    const link = new URL(reset ? "/reset" : "/verify", APP_URL);
    link.hash = raw;
    const stored = await User.updateOne(
      {
        _id: user._id,
        email: user.email,
        disabled: { $ne: true },
        ...(!reset ? { verified: { $ne: true } } : {}),
      },
      reset
        ? { $set: { recovery: hash, recoveryExpires: expiresAt } }
        : {
            $push: {
              verificationLinks: { $each: [{ hash, expiresAt }], $slice: -30 },
            },
          },
    );
    if (
      !stored.modifiedCount ||
      !(await User.exists({
        _id: user._id,
        ...(reset ? { recovery: hash } : { "verificationLinks.hash": hash }),
      }))
    )
      throw new Error("Token storage failed");
    await transport.sendMail({
      from,
      to: user.email,
      subject: reset
        ? "Reset your Learnora password"
        : "Verify your Learnora email",
      text:
        "Learnora\n\nOpen this link within 30 minutes. Ignore this message if you did not request it.\n" +
        link.href,
    });
    return ok(notice);
  } catch (err) {
    if (pending) sent.delete(pending);
    if ((err as { code?: string }).code === "EAUTH")
      return error(
        "Email service authentication failed. Ask your administrator to check the mail credentials.",
        503,
      );
    return error(
      "Delivery or account update failed. Please try again later.",
      503,
    );
  }
}
