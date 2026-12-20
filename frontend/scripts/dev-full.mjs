import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(frontendDir, "..");
const rootServer = path.join(repoRoot, "server");
const bundledServer = path.join(frontendDir, "server");
const serverDir = existsSync(path.join(rootServer, "index.mjs")) ? rootServer : bundledServer;
const serverEntry = path.join(serverDir, "index.mjs");

if (!existsSync(serverEntry)) {
  console.error("Voting API files were not found. Open the full repository or refresh the StackBlitz project.");
  process.exit(1);
}

const token = process.env.LAW_ARENA_ADMIN_TOKEN || randomBytes(24).toString("hex");
const children = [];
let stopping = false;

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill("SIGTERM");
  }
  process.exitCode = code;
}

function start(label, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, LAW_ARENA_ADMIN_TOKEN: token },
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  children.push(child);
  child.on("error", (error) => {
    console.error(`[${label}] ${error.message}`);
    shutdown(1);
  });
  child.on("exit", (code) => {
    if (!stopping && code !== null && code !== 0) shutdown(code);
  });
  return child;
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

console.log("\nTSUL Law Arena — local full preview");
console.log("Voting API: http://localhost:4174");
console.log("Admin API key (paste into the voting panel):");
console.log(token);
console.log("\nKeep this terminal running while testing. This temporary key is for local preview only.\n");

start("Voting API", process.execPath, [serverEntry], serverDir);
start("Vite", process.execPath, ["node_modules/vite/bin/vite.js", "--host", "0.0.0.0"], frontendDir);
