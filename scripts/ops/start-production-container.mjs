import { spawn } from "node:child_process";

import { nextContainerSchedulerTick } from "./production-scheduler-time.mjs";

const web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3000"], { stdio: "inherit" });
let scheduler;
let schedulerTimer;
let stopping = false;

function scheduleNextTick() {
  const { at, scope } = nextContainerSchedulerTick(Date.now());
  schedulerTimer = setTimeout(() => {
    if (stopping) return;
    if (!scheduler) {
      scheduler = spawn(process.execPath, ["scripts/ops/run-production-scheduler.mjs", scope, "--require-serving-release"], {
        stdio: "inherit",
        env: { ...process.env, TAKATAK_SCHEDULER_SOURCE: "host_schedule", GITHUB_EVENT_NAME: "" },
      });
      scheduler.once("error", () => console.error("[production-scheduler] Could not start worker."));
      scheduler.once("close", (code) => {
        scheduler = undefined;
        if (code !== 0 && !stopping) console.error("[production-scheduler] The scheduled passage needs attention.");
      });
    }
    scheduleNextTick();
  }, Math.max(1, at - Date.now()));
}

if (process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") === "https://takatak.ca") {
  if (!process.env.CRON_SECRET?.trim() || !/^[a-f0-9]{40}$/i.test(process.env.SOURCE_COMMIT?.trim() ?? "")) {
    console.error("[production-scheduler] CRON_SECRET and SOURCE_COMMIT are required for container scheduling.");
  } else {
    scheduleNextTick();
  }
}

function stop(signal) {
  stopping = true;
  clearTimeout(schedulerTimer);
  scheduler?.kill(signal);
  web.kill(signal);
}

process.once("SIGTERM", () => stop("SIGTERM"));
process.once("SIGINT", () => stop("SIGINT"));

web.once("error", () => console.error("[production-container] Could not start Next.js."));
web.once("close", (code) => {
  const requestedStop = stopping;
  stopping = true;
  clearTimeout(schedulerTimer);
  scheduler?.kill("SIGTERM");
  process.exitCode = code ?? (requestedStop ? 0 : 1);
});
