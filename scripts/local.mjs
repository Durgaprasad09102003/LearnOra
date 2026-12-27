import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import mongoose from "mongoose";
const test = process.argv.includes("--test");
const folder = test ? ".mongo/test" : ".mongo/dev";
const port = test ? 27187 : 27018;
const uri =
  "mongodb://127.0.0.1:" + port + "/" + (test ? "learnora_test" : "learnora");
mkdirSync(folder, { recursive: true });
const db = spawn(
  process.env.MONGOD_PATH ||
    "C:/Program Files/MongoDB/Server/8.0/bin/mongod.exe",
  [
    "--dbpath",
    folder,
    "--bind_ip",
    "127.0.0.1",
    "--port",
    String(port),
    "--logpath",
    folder + "/server.log",
    "--logappend",
  ],
  { stdio: "inherit" },
);
db.on("error", () =>
  console.error("Set MONGOD_PATH to your mongod.exe location"),
);
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const info = await mongoose.connection.db
    .admin()
    .command({ serverStatus: 1 });
  if (info.pid !== db.pid) throw Error("Port already in use");
  console.log("Compass connection", uri);
  const child = spawn(
    process.execPath,
    test
      ? ["node_modules/@playwright/test/cli.js", "test", "--workers=1"]
      : ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1"],
    {
      env: { ...process.env, MONGODB_URI: uri, LEARNORA_TEST_URI: uri },
      stdio: "inherit",
    },
  );
  process.on("SIGINT", () => child.kill());
  process.exitCode = await new Promise((done) =>
    child.on("exit", (code) => done(code ?? 0)),
  );
} finally {
  if (mongoose.connection.readyState === 1) {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ serverStatus: 1 });
    if (info.pid === db.pid)
      await admin.command({ shutdown: 1 }).catch(() => {});
  }
  await mongoose.disconnect();
}
