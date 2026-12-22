import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile, stat } from "node:fs/promises";
import { VotingStore } from "./voting-store.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(here, "..");
const distDir = path.join(frontendDir, "frontend", "dist");
const port = Number(process.env.PORT || 4174);
const adminToken = process.env.LAW_ARENA_ADMIN_TOKEN || "";
if (Buffer.byteLength(adminToken, "utf8") < 32) {
  throw new Error("LAW_ARENA_ADMIN_TOKEN must be set to a random secret of at least 32 characters.");
}
const store = new VotingStore(process.env.LAW_ARENA_DATA_FILE || path.join(here, "data", "voting.json"));

const participantRateLimits = new Map();
function allowParticipantRequest(request) {
  const key = request.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recent = (participantRateLimits.get(key) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 60) {
    participantRateLimits.set(key, recent);
    return false;
  }
  recent.push(now);
  participantRateLimits.set(key, recent);
  return true;
}

function equalSecret(candidate, expected) {
  const a = Buffer.from(String(candidate || ""));
  const b = Buffer.from(String(expected || ""));
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

function send(response, status, payload) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  response.end(JSON.stringify(payload));
}

async function readBody(request) {
  const maxBytes = 5 * 1024 * 1024;
  const declaredLength = Number(request.headers["content-length"] || 0);
  if (declaredLength > maxBytes) throw new Error("Слишком большой запрос.");
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > maxBytes) throw new Error("Слишком большой запрос.");
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks).toString("utf8");
  return body ? JSON.parse(body) : {};
}

function requireAdmin(request) {
  if (!adminToken) throw new Error("На сервере не задан LAW_ARENA_ADMIN_TOKEN.");
  if (!equalSecret(request.headers.authorization?.replace(/^Bearer\s+/i, ""), adminToken)) {
    const error = new Error("Нет доступа администратора.");
    error.status = 401;
    throw error;
  }
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function serveFrontend(request, response, pathname) {
  if (!["GET", "HEAD"].includes(request.method || "GET")) return false;
  let relative = decodeURIComponent(pathname).replace(/^\/+/, "");
  if (!relative || relative.endsWith("/")) relative += "index.html";
  let filePath = path.resolve(distDir, relative);
  if (!filePath.startsWith(distDir + path.sep) && filePath !== path.join(distDir, "index.html")) {
    send(response, 400, { error: "Некорректный путь." });
    return true;
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("Not a file");
  } catch {
    filePath = path.join(distDir, "index.html");
  }
  try {
    const content = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const isAsset = relative.startsWith("assets/");
    response.writeHead(200, {
      "content-type": mimeTypes[ext] || "application/octet-stream",
      "cache-control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "x-frame-options": "DENY",
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch {
    send(response, 503, { error: "Сборка интерфейса не найдена. Сначала выполните npm run build." });
  }
  return true;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  const method = request.method || "GET";
  try {
    if (method === "GET" && url.pathname === "/api/health") {
      return send(response, 200, { ok: true, service: "tsul-law-arena", storage: "persistent-file" });
    }


    if (method === "GET" && url.pathname === "/api/admin/state") {
      requireAdmin(request);
      return send(response, 200, store.getAppState());
    }

    if (method === "PUT" && url.pathname === "/api/admin/state") {
      requireAdmin(request);
      const body = await readBody(request);
      const result = store.setAppState(body.state, body.expectedRevision);
      await store.save();
      return send(response, 200, result);
    }

    if (method === "GET" && url.pathname === "/api/state") {
      return send(response, 200, store.getPublicAppState());
    }

    if (method === "POST" && url.pathname === "/api/admin/sync") {
      requireAdmin(request);
      const body = await readBody(request);
      const summary = store.syncTeams(body.teams, body.roomIds);
      await store.save();
      return send(response, 200, { ok: true, ...summary });
    }

    const adminMatch = url.pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/(open|close|results)$/);
    if (adminMatch && method === "POST") {
      requireAdmin(request);
      const roomId = decodeURIComponent(adminMatch[1]);
      const action = adminMatch[2];
      let result;
      if (action === "open") result = store.open(roomId);
      if (action === "close") result = store.close(roomId);
      if (action === "results") result = store.showResults(roomId);
      await store.save();
      return send(response, 200, { ok: true, ...result });
    }

    const statusMatch = url.pathname.match(/^\/api\/rooms\/([^/]+)\/status$/);
    if (statusMatch && method === "GET") {
      return send(response, 200, store.publicStatus(decodeURIComponent(statusMatch[1])));
    }

    const optionsMatch = url.pathname.match(/^\/api\/rooms\/([^/]+)\/options$/);
    if (optionsMatch && method === "POST") {
      if (!allowParticipantRequest(request)) return send(response, 429, { error: "Слишком много запросов. Попробуйте позже." });
      const body = await readBody(request);
      return send(response, 200, store.participantOptions(decodeURIComponent(optionsMatch[1]), body.pin));
    }

    const voteMatch = url.pathname.match(/^\/api\/rooms\/([^/]+)\/vote$/);
    if (voteMatch && method === "POST") {
      if (!allowParticipantRequest(request)) return send(response, 429, { error: "Слишком много запросов. Попробуйте позже." });
      const body = await readBody(request);
      const result = store.vote(decodeURIComponent(voteMatch[1]), body.pin, body.candidateTeamId);
      await store.save();
      return send(response, 201, result);
    }

    if (url.pathname.startsWith("/api/")) return send(response, 404, { error: "Маршрут API не найден." });
    if (await serveFrontend(request, response, url.pathname)) return;
    return send(response, 405, { error: "Метод не поддерживается." });
  } catch (error) {
    const status = error.status || (error instanceof SyntaxError ? 400 : 400);
    return send(response, status, { error: error.message || "Ошибка сервера." });
  }
});

await store.init();
server.listen(port, "0.0.0.0", () => {
  console.log(`TSUL Law Arena listening on :${port}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
