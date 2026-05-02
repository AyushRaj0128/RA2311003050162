import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Log } from "@campus/logging-middleware";
import { fetchNotifications, hasAuthToken } from "./notificationClient.js";
import { topPriorityNotifications } from "./priorityService.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const useSample = process.argv.includes("--sample");

async function loadSavedAuthToken() {
  if (process.env.AUTH_TOKEN) {
    return;
  }

  const envPath = join(__dirname, "..", "..", "notification_app_fe", ".env.local");

  try {
    const raw = await readFile(envPath, "utf8");
    const tokenLine = raw
      .split(/\r?\n/)
      .find((line) => line.startsWith("VITE_AUTH_TOKEN="));
    const token = tokenLine?.replace("VITE_AUTH_TOKEN=", "").trim();

    if (token && token !== "replace_with_access_token") {
      process.env.AUTH_TOKEN = token;
    }
  } catch {
    // The explicit AUTH_TOKEN environment variable remains the fallback.
  }
}

async function readSampleNotifications() {
  const fixturePath = join(__dirname, "..", "fixtures", "notifications.sample.json");
  const raw = await readFile(fixturePath, "utf8");
  const parsed = JSON.parse(raw);
  return parsed.notifications;
}

async function main() {
  await loadSavedAuthToken();

  if (!useSample && !hasAuthToken()) {
    process.stderr.write("Set AUTH_TOKEN with the authorization API bearer token, or run npm run stage1:sample.\n");
    process.exitCode = 1;
    return;
  }

  await Log("backend", "info", "service", "starting stage 1 priority notification ranking");

  const notifications = useSample
    ? await readSampleNotifications()
    : await fetchNotifications();

  const topTen = topPriorityNotifications(notifications, { limit: 10 });

  await Log("backend", "info", "service", `computed ${topTen.length} priority notifications`);

  process.stdout.write(`${JSON.stringify({ notifications: topTen }, null, 2)}\n`);
}

main().catch(async (error) => {
  await Log("backend", "fatal", "service", error instanceof Error ? error.message : "stage 1 failed");
  process.stderr.write(`${error instanceof Error ? error.message : "Stage 1 failed"}\n`);
  process.exitCode = 1;
});
