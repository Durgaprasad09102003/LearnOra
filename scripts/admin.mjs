import mongoose from "mongoose";
const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.MONGODB_URI)
  throw Error(
    "Supply the email of an existing trusted learner and configure MONGODB_URI.",
  );
await mongoose.connect(process.env.MONGODB_URI);
try {
  const users = mongoose.connection.collection("learners");
  const user = await users.findOne({ email, disabled: { $ne: true } });
  if (!user || process.argv[3] !== String(user._id))
    throw Error(
      "Confirm the account ID in Compass and pass it as the second argument.",
    );
  await users.updateOne(
    { _id: user._id },
    { $set: { role: "admin" }, $unset: { session: 1, expires: 1 } },
  );
  console.log("Administrator role granted. Sign in again.");
} finally {
  await mongoose.disconnect();
}
