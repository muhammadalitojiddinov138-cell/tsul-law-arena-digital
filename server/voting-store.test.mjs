import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { mkdtemp, rm } from "node:fs/promises";
import { VotingStore } from "./voting-store.mjs";

async function makeStore() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "law-arena-test-"));
  const store = new VotingStore(path.join(directory, "voting.json"));
  await store.init();
  return { store, cleanup: () => rm(directory, { recursive: true, force: true }) };
}

const teams = [
  { id: 1, name: "Team One", room: "01", pin: "LA-001-1234" },
  { id: 2, name: "Team Two", room: "01", pin: "LA-002-2345" },
  { id: 3, name: "Team Three", room: "01", pin: "LA-003-3456" },
  { id: 4, name: "Team Four", room: "02", pin: "LA-004-4567" },
];

test("accepts one vote per team, blocks self-voting and duplicate voting", async () => {
  const { store, cleanup } = await makeStore();
  try {
    store.syncTeams(teams, ["01", "02"]);
    store.open("01");
    assert.throws(() => store.vote("01", teams[0].pin, 1), /Нельзя голосовать/);
    assert.deepEqual(store.vote("01", teams[0].pin, 2), { accepted: true, message: "Голос принят." });
    assert.throws(() => store.vote("01", teams[0].pin, 3), /голос уже принят/);
    assert.equal(store.results("01").totalVotes, 1);
  } finally {
    await cleanup();
  }
});

test("validates room PIN and refuses votes after closing", async () => {
  const { store, cleanup } = await makeStore();
  try {
    store.syncTeams(teams, ["01", "02"]);
    store.open("01");
    assert.throws(() => store.vote("01", teams[3].pin, 2), /не относится/);
    store.close("01");
    assert.throws(() => store.vote("01", teams[0].pin, 2), /закрыто/);
  } finally {
    await cleanup();
  }
});

test("persists votes without storing plaintext PINs", async () => {
  const { store, cleanup } = await makeStore();
  try {
    store.syncTeams(teams, ["01", "02"]);
    store.open("01");
    store.vote("01", teams[0].pin, 2);
    await store.save();
    const reloaded = new VotingStore(store.filePath);
    await reloaded.init();
    assert.equal(reloaded.results("01").totalVotes, 1);
    assert.equal(JSON.stringify(reloaded.state).includes(teams[0].pin), false);
  } finally {
    await cleanup();
  }
});

test("requires voting to be closed before revealing results", async () => {
  const { store, cleanup } = await makeStore();
  try {
    store.syncTeams(teams, ["01", "02"]);
    store.open("01");
    assert.throws(() => store.showResults("01"), /Сначала закройте/);
    store.close("01");
    assert.equal(store.showResults("01").resultsVisible, true);
  } finally {
    await cleanup();
  }
});
