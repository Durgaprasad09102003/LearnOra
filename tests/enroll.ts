import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import type { APIRequestContext } from "@playwright/test";
import { courses } from "../app/public-data";
export const origin = "http://127.0.0.1:3187";
export async function assign(email: string, allowedCourses: string[]) {
  const uri =
    process.env.LEARNORA_TEST_URI || "mongodb://127.0.0.1:27017/learnora_test";
  if (!uri.endsWith("/learnora_test")) throw Error("Expected test database");
  const db = await mongoose.createConnection(uri).asPromise();
  try {
    const result = await db
      .collection("learners")
      .updateOne({ email }, { $set: { allowedCourses } });
    if (!result.matchedCount) throw Error("Missing learner");
  } finally {
    await db.close();
  }
}
export async function enroll(
  api: APIRequestContext,
  ids = courses.map((c) => c[0]),
) {
  const email = randomUUID() + "@example.test";
  const res = await api.post(origin + "/api/account", {
    headers: { origin },
    data: {
      action: "register",
      email,
      password: randomUUID(),
      allowedCourses: ["react"],
      role: "admin",
    },
  });
  if (!res.ok()) throw Error(await res.text());
  if (ids.length) await assign(email, ids);
  return email;
}
