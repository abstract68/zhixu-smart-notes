import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const children = [
  spawn("python", ["-m", "uvicorn", "backend.app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000"], {
    stdio: "inherit",
    shell: isWindows,
  }),
  spawn(isWindows ? "npm.cmd" : "npm", ["run", "dev"], {
    stdio: "inherit",
    shell: isWindows,
  }),
];

let stopping = false;

function stopAll(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  setTimeout(() => process.exit(exitCode), 150);
}

for (const child of children) {
  child.on("exit", (code) => {
    if (!stopping && code && code !== 0) stopAll(code);
  });
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
