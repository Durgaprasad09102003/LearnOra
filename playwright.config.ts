import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  webServer: {
    env: {
      SMTP_URL: "smtp://127.0.0.1:25287",
      MAIL_FROM: "learnora@example.test",
      APP_URL: "http://127.0.0.1:3187",
      MONGODB_URI:
        process.env.LEARNORA_TEST_URI ||
        "mongodb://127.0.0.1:27017/learnora_test",
    },
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3187",
    url: "http://127.0.0.1:3187",
    timeout: 20000,
  },
});
