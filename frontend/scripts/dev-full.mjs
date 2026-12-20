import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(frontendDir, "..");
const token = process.env.LAW_ARENA_ADMIN_TOKEN || randomBytes(24).toString("hex");

const children = [];
function start(label, command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: options.cwd || repoRoot,
    env: { ...process.env, LAW_ARENA_ADMIN_TOKEN: token },
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  child.on("error", (error) => {
    console.error(`[${label}] ${error.message}`);
    shutdown(1);
  });
  child.on("exit", (code) => {
    if (code !== null && code !== 0) shutdown(code);
  });
  children.push(child);
  return child;
}

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (!child.killed) child.kill("SIGTERM");
  process.exitCode = code;
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

console.log("\nTSUL Law Arena — local full preview");
console.log("Voting API: http://localhost:4174");
console.log("Admin API key (paste into the voting panel):");
console.log(token);
console.log("\nKeep this terminal running while testing. This temporary key is for local preview only.\n");

start("Voting API", process.execPath, ["server/index.mjs"]);
start("Vite", process.execPath, ["node_modules/vite/bin/vite.js", "--host", "0.0.0.0"], { cwd: frontendDir });
