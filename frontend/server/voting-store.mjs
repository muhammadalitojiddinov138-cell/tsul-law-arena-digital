import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const emptyState = () => ({ version: 1, teams: [], rooms: {}, updatedAt: null });

function createPinCredentials(pin) {
  const pinSalt = randomBytes(16).toString("hex");
  const pinHash = scryptSync(String(pin).trim(), pinSalt, 32).toString("hex");
  return { pinSalt, pinHash };
}

function verifyPin(pin, team) {
  if (!team.pinSalt || !team.pinHash) return false;
  const candidate = scryptSync(String(pin).trim(), team.pinSalt, 32);
  const stored = Buffer.from(team.pinHash, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

export class VotingStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.state = emptyState();
    this.writeQueue = Promise.resolve();
  }

  async init() {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const parsed = JSON.parse(await readFile(this.filePath, "utf8"));
      if (parsed?.version === 1 && Array.isArray(parsed.teams) && parsed.rooms && typeof parsed.rooms === "object") {
        this.state = parsed;
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await this.persist();
    }
  }

  async persist() {
    const snapshot = JSON.stringify(this.state, null, 2);
    const temporary = this.filePath + "." + randomBytes(6).toString("hex") + ".tmp";
    await writeFile(temporary, snapshot, { mode: 0o600 });
    await rename(temporary, this.filePath);
  }

  async save() {
    this.state.updatedAt = new Date().toISOString();
    this.writeQueue = this.writeQueue.then(() => this.persist());
    await this.writeQueue;
  }

  syncTeams(teams, roomIds) {
    if (!Array.isArray(teams) || !Array.isArray(roomIds)) throw new Error("Некорректный список команд или аудиторий.");
    if (teams.length < 2 || teams.length > 100) throw new Error("Количество команд должно быть от 2 до 100.");
    if (roomIds.length < 1 || roomIds.length > 20) throw new Error("Некорректное количество аудиторий.");
    const rooms = new Set(roomIds.map(String));
    const seenIds = new Set();
    const seenPins = new Set();
    const normalized = teams.map((team) => {
      const id = Number(team.id);
      const name = String(team.name ?? "").trim().slice(0, 100);
      const room = String(team.room ?? "");
      const pin = String(team.pin ?? "").trim();
      if (!Number.isSafeInteger(id) || id <= 0 || !name || !rooms.has(room) || pin.length < 6 || pin.length > 80) {
        throw new Error("Проверьте ID, название, аудиторию и PIN каждой команды.");
      }
      if (seenIds.has(id) || seenPins.has(pin)) throw new Error("ID команд и PIN-коды должны быть уникальными.");
      seenIds.add(id);
      seenPins.add(pin);
      return { id, name, room, ...createPinCredentials(pin) };
    });
    this.state.teams = normalized;
    for (const roomId of rooms) {
      if (!this.state.rooms[roomId]) this.state.rooms[roomId] = { open: false, resultsVisible: false, game: 1, votes: {}, openedAt: null, closedAt: null };
    }
    for (const roomId of Object.keys(this.state.rooms)) {
      if (!rooms.has(roomId)) delete this.state.rooms[roomId];
    }
    return { teams: normalized.length, rooms: rooms.size };
  }

  open(roomId) {
    const room = this.requireRoom(roomId);
    room.open = true;
    room.resultsVisible = false;
    room.votes = {};
    room.game = Number(room.game || 1);
    room.openedAt = new Date().toISOString();
    room.closedAt = null;
    return this.publicStatus(roomId);
  }

  close(roomId) {
    const room = this.requireRoom(roomId);
    room.open = false;
    room.closedAt = new Date().toISOString();
    return this.publicStatus(roomId);
  }

  showResults(roomId) {
    const room = this.requireRoom(roomId);
    if (room.open) throw new Error("Сначала закройте голосование.");
    room.resultsVisible = true;
    return this.results(roomId);
  }

  requireRoom(roomId) {
    const room = this.state.rooms[String(roomId)];
    if (!room) throw new Error("Аудитория не найдена.");
    return room;
  }

  publicStatus(roomId) {
    const room = this.requireRoom(roomId);
    return { roomId: String(roomId), open: room.open, resultsVisible: room.resultsVisible, game: room.game };
  }

  vote(roomId, pin, candidateTeamId) {
    const room = this.requireRoom(roomId);
    if (!room.open) throw new Error("Голосование сейчас закрыто.");
    const voter = this.state.teams.find((team) => verifyPin(pin, team));
    if (!voter) throw new Error("Неверный PIN-код.");
    if (voter.room !== String(roomId)) throw new Error("Этот PIN-код не относится к выбранной аудитории.");
    const candidate = this.state.teams.find((team) => team.id === Number(candidateTeamId) && team.room === String(roomId));
    if (!candidate) throw new Error("Выбранная команда не найдена в этой аудитории.");
    if (candidate.id === voter.id) throw new Error("Нельзя голосовать за свою команду.");
    if (Object.hasOwn(room.votes, String(voter.id))) throw new Error("От этой команды голос уже принят.");
    room.votes[String(voter.id)] = candidate.id;
    return { accepted: true, message: "Голос принят." };
  }

  results(roomId) {
    const room = this.requireRoom(roomId);
    const counts = new Map(this.state.teams.filter((team) => team.room === String(roomId)).map((team) => [team.id, 0]));
    for (const candidateId of Object.values(room.votes)) counts.set(candidateId, (counts.get(candidateId) ?? 0) + 1);
    return {
      roomId: String(roomId),
      open: room.open,
      resultsVisible: room.resultsVisible,
      totalVotes: Object.keys(room.votes).length,
      results: this.state.teams
        .filter((team) => team.room === String(roomId))
        .map((team) => ({ teamId: team.id, teamName: team.name, votes: counts.get(team.id) ?? 0 }))
        .sort((a, b) => b.votes - a.votes || a.teamName.localeCompare(b.teamName)),
    };
  }

  participantOptions(roomId, pin) {
    const room = this.requireRoom(roomId);
    const voter = this.state.teams.find((team) => verifyPin(pin, team));
    if (!voter || voter.room !== String(roomId)) throw new Error("Неверный PIN-код для этой аудитории.");
    if (Object.hasOwn(room.votes, String(voter.id))) throw new Error("От этой команды голос уже принят.");
    return {
      roomId: String(roomId),
      open: room.open,
      voterTeam: voter.name,
      candidates: this.state.teams
        .filter((team) => team.room === String(roomId) && team.id !== voter.id)
        .map(({ id, name }) => ({ id, name })),
    };
  }
}
