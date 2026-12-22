import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { mkdtemp, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const serverFile = fileURLToPath(new URL("../frontend/server/index.mjs", import.meta.url));

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function startServer(directory) {
  const port = await freePort();
  const token = randomBytes(32).toString("hex");
  const child = spawn(process.execPath, [serverFile], {
    env: {
      ...process.env,
      PORT: String(port),
      LAW_ARENA_ADMIN_TOKEN: token,
      LAW_ARENA_DATA_FILE: path.join(directory, "arena.json"),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk.toString(); });
  child.stderr.on("data", (chunk) => { output += chunk.toString(); });
  const baseUrl = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Server exited early: ${output}`);
    try {
      const response = await fetch(baseUrl + "/api/health");
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!ready) {
    child.kill("SIGKILL");
    throw new Error(`Server did not become ready: ${output}`);
  }
  return {
    child,
    baseUrl,
    token,
    async stop() {
      if (child.exitCode !== null) return;
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGTERM");
      let timeout;
      await Promise.race([
        exited,
        new Promise((resolve) => {
          timeout = setTimeout(() => {
            child.kill("SIGKILL");
            resolve();
          }, 2500);
        }),
      ]);
      if (timeout) clearTimeout(timeout);
    },
  };
}

async function jsonRequest(baseUrl, route, options = {}) {
  const response = await fetch(baseUrl + route, {
    ...options,
    headers: { "content-type": "application/json", ...(options.headers || {}) },
  });
  const payload = await response.json();
  return { response, payload };
}

test("production API persists organizer state and voting across restarts", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tsul-law-arena-api-"));
  let service;
  try {
    service = await startServer(directory);
    const { baseUrl, token } = service;
    const auth = { Authorization: `Bearer ${token}` };

    const unauthenticated = await jsonRequest(baseUrl, "/api/admin/state");
    assert.equal(unauthenticated.response.status, 401);

    const initial = await jsonRequest(baseUrl, "/api/admin/state", { headers: auth });
    assert.equal(initial.response.status, 200);
    assert.equal(initial.payload.revision, 0);
    assert.equal(initial.payload.state, null);

    const teams = [
      { id: 1, name: "Alpha", room: "01", members: ["A", "B", "C"], pin: "LA-001-1111" },
      { id: 2, name: "Beta", room: "01", members: ["D", "E", "F"], pin: "LA-002-2222" },
    ];
    const state = {
      teams,
      rooms: [{ id: "01", name: "Auditorium 01", host: "Private host name" }],
      catastrophes: [{ id: 1, name: "Scenario", description: "Test scenario" }],
      assignments: [{ roomId: "01", game: 1, catastropheId: 1 }],
      confirmedCatastropheGames: [1],
      history: ["x".repeat(24_000)],
      activeTeamByRoom: { "01": 1 },
      gameByRoom: { "01": 1 },
      finalTeams: [],
      finalReady: false,
      superFinalTeams: [],
      roundOneConfirmed: true,
      roundTwoTeams: [],
      roundTwoConfirmed: false,
      timers: { "01": { seconds: 0, running: true, phase: 0, endsAt: Date.now() + 30_000 } },
    };

    const saved = await jsonRequest(baseUrl, "/api/admin/state", {
      method: "PUT",
      headers: auth,
      body: JSON.stringify({ expectedRevision: 0, state }),
    });
    assert.equal(saved.response.status, 200);
    assert.equal(saved.payload.revision, 1);

    const stale = await jsonRequest(baseUrl, "/api/admin/state", {
      method: "PUT",
      headers: auth,
      body: JSON.stringify({ expectedRevision: 0, state }),
    });
    assert.equal(stale.response.status, 409);

    const publicState = await jsonRequest(baseUrl, "/api/state");
    assert.equal(publicState.response.status, 200);
    assert.deepEqual(publicState.payload.state.teams, [
      { id: 1, name: "Alpha", room: "01" },
      { id: 2, name: "Beta", room: "01" },
    ]);
    assert.equal("history" in publicState.payload.state, false);
    assert.equal(JSON.stringify(publicState.payload).includes("LA-001-1111"), false);
    assert.equal(JSON.stringify(publicState.payload).includes("Private host name"), false);

    const synced = await jsonRequest(baseUrl, "/api/admin/sync", {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ teams, roomIds: ["01"] }),
    });
    assert.equal(synced.response.status, 200);

    const opened = await jsonRequest(baseUrl, "/api/admin/rooms/01/open", {
      method: "POST",
      headers: auth,
    });
    assert.equal(opened.response.status, 200);
    assert.equal(opened.payload.open, true);

    const accepted = await jsonRequest(baseUrl, "/api/rooms/01/vote", {
      method: "POST",
      body: JSON.stringify({ pin: "LA-001-1111", candidateTeamId: 2 }),
    });
    assert.equal(accepted.response.status, 201);

    const reopened = await jsonRequest(baseUrl, "/api/admin/rooms/01/open", {
      method: "POST",
      headers: auth,
    });
    assert.equal(reopened.response.status, 400);

    const duplicate = await jsonRequest(baseUrl, "/api/rooms/01/vote", {
      method: "POST",
      body: JSON.stringify({ pin: "LA-001-1111", candidateTeamId: 2 }),
    });
    assert.equal(duplicate.response.status, 400);

    await jsonRequest(baseUrl, "/api/admin/rooms/01/close", {
      method: "POST",
      headers: auth,
    });
    const results = await jsonRequest(baseUrl, "/api/admin/rooms/01/results", {
      method: "POST",
      headers: auth,
    });
    assert.equal(results.response.status, 200);
    assert.equal(results.payload.totalVotes, 1);

    await service.stop();
    service = await startServer(directory);

    const restoredState = await jsonRequest(service.baseUrl, "/api/admin/state", {
      headers: { Authorization: `Bearer ${service.token}` },
    });
    assert.equal(restoredState.payload.revision, 1);
    assert.equal(restoredState.payload.state.history[0].length, 24_000);

    const restoredResults = await jsonRequest(service.baseUrl, "/api/admin/rooms/01/results", {
      method: "POST",
      headers: { Authorization: `Bearer ${service.token}` },
    });
    assert.equal(restoredResults.response.status, 200);
    assert.equal(restoredResults.payload.totalVotes, 1);
    assert.equal(restoredResults.payload.resultsVisible, true);
  } finally {
    if (service) await service.stop();
    await rm(directory, { recursive: true, force: true });
  }
});
