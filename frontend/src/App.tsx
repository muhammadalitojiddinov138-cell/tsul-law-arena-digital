
import { useEffect, useRef, useState } from "react";
import { translateText, watchLanguage, type Language } from "./i18n";

type Page =
  | "Обзор"
  | "Команды"
  | "Аудитории"
  | "Катастрофы"
  | "Распределение"
  | "Таймер"
  | "Голосование"
  | "Финал"
  | "История"
  | "Настройки";

type Team = {
  id: number;
  name: string;
  members: string[];
  room: string;
  pin?: string;
};

type Room = {
  id: string;
  name: string;
  host: string;
};

type Catastrophe = {
  id: number;
  name: string;
  description: string;
};

type Assignment = {
  roomId: string;
  game: number;
  catastropheId: number;
};

type Timer = {
  seconds: number;
  running: boolean;
  phase: number;
  endsAt?: number;
};

const PAGES: Page[] = [
  "Обзор",
  "Команды",
  "Аудитории",
  "Катастрофы",
  "Распределение",
  "Таймер",
  "Голосование",
  "Финал",
  "История",
  "Настройки",
];

const PHASES = [
  { name: "Катастрофа", seconds: 300 },
  { name: "Подготовка", seconds: 300 },
  { name: "Презентация команды", seconds: 90 },
  { name: "Подготовка к вопросам", seconds: 90 },
  { name: "Дебаты", seconds: 180 },
  { name: "Голосование", seconds: 60 },
  { name: "Подсчёт результатов", seconds: 30 },
];

const DEFAULT_TEAMS: Team[] = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  name: `Команда ${i + 1}`,
  members: ["", "", ""],
  room: `0${Math.floor(i / 5) + 1}`,
}));

const DEFAULT_ROOMS: Room[] = [
  { id: "01", name: "Аудитория 01", host: "" },
  { id: "02", name: "Аудитория 02", host: "" },
  { id: "03", name: "Аудитория 03", host: "" },
];

const DEFAULT_CATASTROPHES: Catastrophe[] = [
  {
    id: 1,
    name: "Глобальная пандемия",
    description: "Масштабная угроза здоровью населения.",
  },
  {
    id: 2,
    name: "Природная катастрофа",
    description: "Стихийное бедствие угрожает региону.",
  },
  {
    id: 3,
    name: "Технологический кризис",
    description: "Критическая инфраструктура вышла из строя.",
  },
  {
    id: 4,
    name: "Экологическая катастрофа",
    description: "Опасное загрязнение окружающей среды.",
  },
  {
    id: 5,
    name: "Военный конфликт",
    description: "Возникла угроза безопасности населения.",
  },
  {
    id: 6,
    name: "Экономический коллапс",
    description: "Финансовая система находится на грани краха.",
  },
];

function loadData<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getFilledMemberCount(team: Team) {
  return team.members.filter((member) => {
    const value = member.trim();
    return value !== "" && !/^Участник\s+\d+$/i.test(value);
  }).length;
}

function isTeamComplete(team: Team) {
  return team.members.length === 3 && getFilledMemberCount(team) === 3;
}

function getDistributionIssues(candidateTeams: Team[], rooms: Room[]) {
  const issues: string[] = [];

  if (candidateTeams.length !== 15) {
    issues.push(`В системе должно быть ровно 15 команд. Сейчас: ${candidateTeams.length}.`);
  }

  if (rooms.length !== 3) {
    issues.push(`Для игры нужны ровно 3 аудитории. Сейчас: ${rooms.length}.`);
  }

  rooms.forEach((room) => {
    const count = candidateTeams.filter((team) => team.room === room.id).length;
    if (count !== 5) {
      issues.push(`${room.name}: ${count} из 5 команд.`);
    }
  });

  const incomplete = candidateTeams.filter((team) => !isTeamComplete(team));
  if (incomplete.length) {
    issues.push(`Не заполнены три участника в командах: ${incomplete.map((team) => team.name).join(', ')}.`);
  }

  return issues;
}

function shuffleArray<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function formatTime(seconds: number) {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
}

function playTimerAlarm() {
  try {
    const AudioContextClass =
      window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    [0, 0.28, 0.56].forEach((delay) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, audioContext.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.22, audioContext.currentTime + delay + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + delay + 0.2);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(audioContext.currentTime + delay);
      oscillator.stop(audioContext.currentTime + delay + 0.22);
    });
    window.setTimeout(() => void audioContext.close(), 1200);
  } catch (error) {
    console.warn("Не удалось воспроизвести сигнал таймера", error);
  }
}

function generateTeamPin(existingTeams: Team[], teamId: number) {
  const usedPins = new Set(existingTeams.map((team) => team.pin).filter(Boolean));
  let pin = "";
  do {
    pin = `LA-${String(teamId).padStart(3, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (usedPins.has(pin));
  return pin;
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => new URLSearchParams(window.location.search).get("lang") === "uz" || (new URLSearchParams(window.location.search).get("lang") !== "ru" && localStorage.getItem("law-arena-language-v1") === "uz") ? "uz" : "ru");
  useEffect(() => {
    localStorage.setItem("law-arena-language-v1", language);
    return watchLanguage(language);
  }, [language]);

  const [activePage, setActivePage] = useState<Page>("Обзор");

  const [teams, setTeams] = useState<Team[]>(() => {
    const savedTeams = loadData<Team[]>("law-arena-teams-v2", DEFAULT_TEAMS);
    const migratedTeams: Team[] = [];
    savedTeams.forEach((team) => {
      migratedTeams.push({
        ...team,
        pin: team.pin || generateTeamPin(migratedTeams, team.id),
      });
    });
    return migratedTeams;
  });

  const [rooms, setRooms] = useState<Room[]>(() =>
    loadData("law-arena-rooms-v2", DEFAULT_ROOMS)
  );

  const [catastrophes, setCatastrophes] = useState<Catastrophe[]>(() =>
    loadData("law-arena-catastrophes-v2", DEFAULT_CATASTROPHES)
  );

  const [assignments, setAssignments] = useState<Assignment[]>(() =>
    loadData("law-arena-assignments-v2", [])
  );

  const [confirmedCatastropheGames, setConfirmedCatastropheGames] = useState<number[]>(() =>
    loadData("law-arena-confirmed-catastrophe-games-v2", [])
  );

  const [history, setHistory] = useState<string[]>(() =>
    loadData("law-arena-history-v2", ["Система инициализирована"])
  );

  const [selectedRoom, setSelectedRoom] = useState("01");
  const [activeTeamByRoom, setActiveTeamByRoom] = useState<Record<string, number | null>>(() =>
    loadData("law-arena-active-teams-v2", {})
  );
  const [gameByRoom, setGameByRoom] = useState<Record<string, number>>(() =>
    loadData("law-arena-game-by-room-v2", {})
  );
  const displayRoomId = new URLSearchParams(window.location.search).get("display");
  const isParticipantDisplay = displayRoomId !== null;
  const voteRoomId = new URLSearchParams(window.location.search).get("vote");
  const isParticipantVote = voteRoomId !== null;
  const isParticipantView = isParticipantDisplay || isParticipantVote;
  const [votingOpen, setVotingOpen] = useState(false);
  const [votingRoom, setVotingRoom] = useState("01");
  const [votesVisible, setVotesVisible] = useState(false);
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem("law-arena-admin-token") || "");
  const [votingResults, setVotingResults] = useState<Array<{ teamId: number; teamName: string; votes: number }>>([]);
  const [votingMessage, setVotingMessage] = useState("");
  const [participantPin, setParticipantPin] = useState("");
  const [participantOptions, setParticipantOptions] = useState<{ voterTeam: string; candidates: Array<{ id: number; name: string }>; open: boolean } | null>(null);
  const [participantCandidate, setParticipantCandidate] = useState("");
  const [participantMessage, setParticipantMessage] = useState("");
  const [participantLoading, setParticipantLoading] = useState(false);

  const [finalTeams, setFinalTeams] = useState<Team[]>(() =>
    loadData("law-arena-final-teams-v2", [])
  );
  const [finalReady, setFinalReady] = useState<boolean>(() =>
    loadData("law-arena-final-ready-v2", false)
  );
  const [superFinalTeams, setSuperFinalTeams] = useState<Team[]>(() =>
    loadData("law-arena-super-final-teams-v2", [])
  );

  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamRoom, setNewTeamRoom] = useState("01");
  const [teamSearch, setTeamSearch] = useState("");
  const [teamRoomFilter, setTeamRoomFilter] = useState("all");

  const [newCatastropheName, setNewCatastropheName] = useState("");
  const [newCatastropheDescription, setNewCatastropheDescription] =
    useState("");

  const [roundOneConfirmed, setRoundOneConfirmed] = useState<boolean>(() =>
    loadData("law-arena-round-one-confirmed-v2", false)
  );

  const [roundTwoTeams, setRoundTwoTeams] = useState<Team[]>(() =>
    loadData("law-arena-round-two-v2", [])
  );

  const [roundTwoConfirmed, setRoundTwoConfirmed] = useState<boolean>(() =>
    loadData("law-arena-round-two-confirmed-v2", false)
  );

  const [timers, setTimers] = useState<Record<string, Timer>>(() =>
    loadData(
      "law-arena-timers-v2",
      Object.fromEntries(
        DEFAULT_ROOMS.map((room) => [
          room.id,
          { seconds: PHASES[0].seconds, running: false, phase: 0 },
        ])
      )
    )
  );

  const previousTimers = useRef<Record<string, Timer>>(timers);

  useEffect(() => {
    let active = true;
    fetch(`/api/rooms/${encodeURIComponent(votingRoom)}/status`)
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (active && result) setVotingOpen(Boolean(result.open)); })
      .catch(() => { if (active) setVotingOpen(false); });
    return () => { active = false; };
  }, [votingRoom]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-teams-v2", JSON.stringify(teams));
  }, [teams, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-rooms-v2", JSON.stringify(rooms));
  }, [rooms, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem(
      "law-arena-catastrophes-v2",
      JSON.stringify(catastrophes)
    );
  }, [catastrophes, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem(
      "law-arena-assignments-v2",
      JSON.stringify(assignments)
    );
  }, [assignments, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem(
      "law-arena-confirmed-catastrophe-games-v2",
      JSON.stringify(confirmedCatastropheGames)
    );
  }, [confirmedCatastropheGames, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-history-v2", JSON.stringify(history));
  }, [history, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-final-teams-v2", JSON.stringify(finalTeams));
  }, [finalTeams, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-final-ready-v2", JSON.stringify(finalReady));
  }, [finalReady, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-super-final-teams-v2", JSON.stringify(superFinalTeams));
  }, [superFinalTeams, isParticipantView]);

  useEffect(() => {
    // Participant displays are read-only: only the admin controller writes timer state.
    if (isParticipantView) return;
    localStorage.setItem("law-arena-timers-v2", JSON.stringify(timers));
  }, [timers, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-active-teams-v2", JSON.stringify(activeTeamByRoom));
  }, [activeTeamByRoom, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem("law-arena-game-by-room-v2", JSON.stringify(gameByRoom));
  }, [gameByRoom, isParticipantView]);


  const serverRevisionRef = useRef(0);
  const lastServerSnapshotRef = useRef("");
  const [serverSyncStatus, setServerSyncStatus] = useState<"local" | "loading" | "saving" | "synced" | "error">("local");
  const serverHydrated = useRef(false);

  function applyServerSnapshot(snapshot: Record<string, any>) {
    if (!snapshot || typeof snapshot !== "object") return;
    if (Array.isArray(snapshot.teams)) setTeams(snapshot.teams);
    if (Array.isArray(snapshot.rooms)) setRooms(snapshot.rooms);
    if (Array.isArray(snapshot.catastrophes)) setCatastrophes(snapshot.catastrophes);
    if (Array.isArray(snapshot.assignments)) setAssignments(snapshot.assignments);
    if (Array.isArray(snapshot.confirmedCatastropheGames)) setConfirmedCatastropheGames(snapshot.confirmedCatastropheGames);
    if (Array.isArray(snapshot.history)) setHistory(snapshot.history);
    if (snapshot.activeTeamByRoom && typeof snapshot.activeTeamByRoom === "object") setActiveTeamByRoom(snapshot.activeTeamByRoom);
    if (snapshot.gameByRoom && typeof snapshot.gameByRoom === "object") setGameByRoom(snapshot.gameByRoom);
    if (Array.isArray(snapshot.finalTeams)) setFinalTeams(snapshot.finalTeams);
    if (typeof snapshot.finalReady === "boolean") setFinalReady(snapshot.finalReady);
    if (Array.isArray(snapshot.superFinalTeams)) setSuperFinalTeams(snapshot.superFinalTeams);
    if (typeof snapshot.roundOneConfirmed === "boolean") setRoundOneConfirmed(snapshot.roundOneConfirmed);
    if (Array.isArray(snapshot.roundTwoTeams)) setRoundTwoTeams(snapshot.roundTwoTeams);
    if (typeof snapshot.roundTwoConfirmed === "boolean") setRoundTwoConfirmed(snapshot.roundTwoConfirmed);
    if (snapshot.timers && typeof snapshot.timers === "object") {
      const now = Date.now();
      const restoredTimers = Object.fromEntries(Object.entries(snapshot.timers).map(([roomId, value]) => {
        const timer = value as Timer;
        if (!timer.running || !timer.endsAt) return [roomId, timer];
        const seconds = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
        return [roomId, { ...timer, seconds, running: seconds > 0 }];
      }));
      setTimers(restoredTimers);
    }
  }

  const buildServerSnapshot = () => ({
    teams, rooms, catastrophes, assignments, confirmedCatastropheGames, history,
    activeTeamByRoom, gameByRoom, finalTeams, finalReady, superFinalTeams,
    roundOneConfirmed, roundTwoTeams, roundTwoConfirmed,
    // While running, persist the absolute deadline instead of every 200ms display tick.
    timers: Object.fromEntries(Object.entries(timers).map(([roomId, timer]) => [
      roomId,
      timer.running && timer.endsAt ? { ...timer, seconds: 0 } : timer,
    ])),
  });
  const serverSnapshotPayload = JSON.stringify(buildServerSnapshot());

  useEffect(() => {
    if (isParticipantDisplay) {
      let active = true;
      const refresh = async () => {
        try {
          const response = await fetch("/api/state", { cache: "no-store" });
          if (!response.ok) throw new Error("Не удалось получить состояние платформы.");
          const payload = await response.json();
          if (active && payload.state) applyServerSnapshot(payload.state);
        } catch (error) {
          if (active) console.warn("Не удалось синхронизировать экран аудитории", error);
        }
      };
      void refresh();
      const interval = window.setInterval(refresh, 1200);
      return () => { active = false; window.clearInterval(interval); };
    }
    if (isParticipantVote) {
      serverHydrated.current = false;
      setServerSyncStatus("local");
      return;
    }
    if (!adminToken.trim()) {
      serverHydrated.current = false;
      setServerSyncStatus("local");
      return;
    }
    let active = true;
    serverHydrated.current = false;
    setServerSyncStatus("loading");
    sessionStorage.setItem("law-arena-admin-token", adminToken.trim());
    fetch("/api/admin/state", {
      headers: { Authorization: `Bearer ${adminToken.trim()}` },
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Не удалось загрузить данные сервера.");
        return payload;
      })
      .then(async (payload) => {
        if (!active) return;
        serverRevisionRef.current = Number(payload.revision || 0);
        if (payload.state) {
          lastServerSnapshotRef.current = JSON.stringify(payload.state);
          applyServerSnapshot(payload.state);
        } else {
          const initialState = buildServerSnapshot();
          const saveResponse = await fetch("/api/admin/state", {
            method: "PUT",
            headers: {
              "content-type": "application/json",
              Authorization: `Bearer ${adminToken.trim()}`,
            },
            body: JSON.stringify({ expectedRevision: serverRevisionRef.current, state: initialState }),
          });
          const saved = await saveResponse.json().catch(() => ({}));
          if (!saveResponse.ok) throw new Error(saved.error || "Не удалось сохранить начальное состояние платформы.");
          serverRevisionRef.current = Number(saved.revision || serverRevisionRef.current);
          lastServerSnapshotRef.current = JSON.stringify(saved.state || initialState);
        }
        serverHydrated.current = true;
        setServerSyncStatus("synced");
      })
      .catch((error) => {
        if (!active) return;
        serverHydrated.current = false;
        setServerSyncStatus("error");
        setVotingMessage(error instanceof Error ? error.message : "Ошибка синхронизации.");
      });
    return () => { active = false; };
  }, [adminToken, isParticipantDisplay, isParticipantVote]);

  useEffect(() => {
    if (isParticipantView || !adminToken.trim() || !serverHydrated.current) return;
    if (serverSnapshotPayload === lastServerSnapshotRef.current) return;
    setServerSyncStatus("saving");
    const snapshot = JSON.parse(serverSnapshotPayload);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/admin/state", {
          method: "PUT",
          headers: {
            "content-type": "application/json",
            Authorization: `Bearer ${adminToken.trim()}`,
          },
          body: JSON.stringify({ expectedRevision: serverRevisionRef.current, state: snapshot }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Не удалось сохранить данные платформы.");
        serverRevisionRef.current = Number(payload.revision || serverRevisionRef.current);
        lastServerSnapshotRef.current = serverSnapshotPayload;
        setServerSyncStatus("synced");
      } catch (error) {
        if (error instanceof Error && error.message.includes("Данные уже изменились")) {
          serverHydrated.current = false;
        }
        setServerSyncStatus("error");
        setVotingMessage(error instanceof Error ? error.message : "Ошибка сохранения данных.");
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [serverSnapshotPayload, adminToken, isParticipantView]);

  // Синхронизация экранов в разных вкладках одного браузера.
  useEffect(() => {
    if (isParticipantView) return;
    function syncFromStorage(event: StorageEvent) {
      if (!event.key || event.newValue === null) return;
      try {
        const value = JSON.parse(event.newValue);
        switch (event.key) {
          case "law-arena-timers-v2": setTimers(value); break;
          case "law-arena-teams-v2": setTeams(value); break;
          case "law-arena-rooms-v2": setRooms(value); break;
          case "law-arena-catastrophes-v2": setCatastrophes(value); break;
          case "law-arena-assignments-v2": setAssignments(value); break;
          case "law-arena-active-teams-v2": setActiveTeamByRoom(value); break;
          case "law-arena-game-by-room-v2": setGameByRoom(value); break;
          default: break;
        }
      } catch (error) {
        console.warn("Не удалось обновить экран участника", error);
      }
    }
    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, [isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem(
      "law-arena-round-two-v2",
      JSON.stringify(roundTwoTeams)
    );
  }, [roundTwoTeams, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem(
      "law-arena-round-one-confirmed-v2",
      JSON.stringify(roundOneConfirmed)
    );
  }, [roundOneConfirmed, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    localStorage.setItem(
      "law-arena-round-two-confirmed-v2",
      JSON.stringify(roundTwoConfirmed)
    );
  }, [roundTwoConfirmed, isParticipantView]);

  useEffect(() => {
    if (isParticipantView) return;
    Object.entries(timers).forEach(([roomId, timer]) => {
      const previous = previousTimers.current[roomId];
      if (previous && previous.seconds > 0 && timer.seconds === 0) {
        playTimerAlarm();
        const roomName = rooms.find((room) => room.id === roomId)?.name || roomId;
        logTimerAlarm(roomName);
      }
    });
    previousTimers.current = timers;
  }, [timers, isParticipantView]);

  // Рассчитываем остаток от абсолютного времени окончания, а не от тиков интервала.
  // Поэтому таймер не отстаёт, когда вкладка работает в фоне или браузер занят.
  useEffect(() => {
    // Every screen derives the countdown from the same absolute deadline.
    const interval = window.setInterval(() => {
      const now = Date.now();
      setTimers((current) => {
        let changed = false;
        const updated = { ...current };
        Object.entries(current).forEach(([roomId, timer]) => {
          if (!timer.running) return;
          const endsAt = timer.endsAt ?? (now + Math.max(0, timer.seconds) * 1000);
          const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
          if (timer.endsAt !== endsAt || timer.seconds !== remaining || (remaining === 0 && timer.running)) {
            changed = true;
            updated[roomId] = { ...timer, endsAt, seconds: remaining, running: remaining > 0 };
          }
        });
        return changed ? updated : current;
      });
    }, 200);
    return () => window.clearInterval(interval);
  }, []);

  function logAction(message: string) {
    const time = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });

    setHistory((current) =>
      [`${time} — ${message}`, ...current].slice(0, 100)
    );
  }

  function logTimerAlarm(roomName: string) {
    const time = new Date().toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setHistory((current) => [`${time} — Время этапа завершилось: ${roomName}`, ...current].slice(0, 100));
  }

  function updateTimer(roomId: string, changes: Partial<Timer>) {
    setTimers((current) => ({
      ...current,
      [roomId]: { ...current[roomId], ...changes },
    }));
  }

  function resetRoomSelection(game: 1 | 2) {
    setActiveTeamByRoom({});
    setGameByRoom(Object.fromEntries(rooms.map((room) => [room.id, game])));
  }

  // КОМАНДЫ

  function addTeam() {
    const name = newTeamName.trim();

    if (!name) {
      alert("Введите название команды.");
      return;
    }

    const duplicate = teams.some(
      (team) => team.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      alert("Команда с таким названием уже существует.");
      return;
    }

    const nextId = Math.max(0, ...teams.map((team) => team.id)) + 1;

    setTeams((current) => [
      ...current,
      {
        id: nextId,
        name,
        members: ["", "", ""],
        room: newTeamRoom,
        pin: generateTeamPin(current, nextId),
      },
    ]);
    setRoundOneConfirmed(false);
    setRoundTwoConfirmed(false);
    resetRoomSelection(1);
    setFinalReady(false);

    logAction(`Добавлена команда «${name}»`);
    setNewTeamName("");
  }

  function deleteTeam(id: number) {
    const team = teams.find((item) => item.id === id);

    if (!team || !window.confirm(`Удалить команду «${team.name}»?`)) {
      return;
    }

    setTeams((current) => current.filter((item) => item.id !== id));
    setRoundOneConfirmed(false);
    setRoundTwoConfirmed(false);
    resetRoomSelection(1);

    setRoundTwoTeams((current) =>
      current.filter((item) => item.id !== id)
    );

    setFinalTeams((current) =>
      current.filter((item) => item.id !== id)
    );

    setSuperFinalTeams((current) =>
      current.filter((item) => item.id !== id)
    );
    setFinalReady(false);

    logAction(`Удалена команда «${team.name}»`);
  }

  function updateTeam(id: number, changes: Partial<Team>) {
    setTeams((current) =>
      current.map((team) =>
        team.id === id ? { ...team, ...changes } : team
      )
    );
    setRoundTwoTeams((current) => current.map((team) => team.id === id
      ? {
          ...team,
          ...(changes.name !== undefined ? { name: changes.name } : {}),
          ...(changes.members !== undefined ? { members: changes.members } : {}),
          ...(changes.pin !== undefined ? { pin: changes.pin } : {}),
        }
      : team
    ));
    setFinalTeams((current) =>
      current.map((team) => team.id === id ? { ...team, ...changes } : team)
    );
    setSuperFinalTeams((current) =>
      current.map((team) => team.id === id ? { ...team, ...changes } : team)
    );
    if (roundOneConfirmed || roundTwoConfirmed) resetRoomSelection(1);
    setRoundOneConfirmed(false);
    setRoundTwoConfirmed(false);
    setFinalReady(false);
  }

  function updateTeamMember(
    teamId: number,
    memberIndex: number,
    value: string
  ) {
    setTeams((current) =>
      current.map((team) => {
        if (team.id !== teamId) return team;

        const members = [...team.members];
        members[memberIndex] = value;

        return { ...team, members };
      })
    );
    setRoundTwoTeams((current) =>
      current.map((team) => {
        if (team.id !== teamId) return team;
        const members = [...team.members];
        members[memberIndex] = value;
        return { ...team, members };
      })
    );
    setFinalTeams((current) =>
      current.map((team) => {
        if (team.id !== teamId) return team;
        const members = [...team.members];
        members[memberIndex] = value;
        return { ...team, members };
      })
    );
    setSuperFinalTeams((current) =>
      current.map((team) => {
        if (team.id !== teamId) return team;
        const members = [...team.members];
        members[memberIndex] = value;
        return { ...team, members };
      })
    );
    if (roundOneConfirmed || roundTwoConfirmed) resetRoomSelection(1);
    setRoundOneConfirmed(false);
    setRoundTwoConfirmed(false);
    setFinalReady(false);
  }

  function addTeamMember(teamId: number) {
    const team = teams.find((item) => item.id === teamId);

    if (!team) return;

    if (team.members.length >= 3) {
      alert("По регламенту в команде должно быть ровно 3 участника.");
      return;
    }

    updateTeam(teamId, {
      members: [...team.members, ""],
    });
    logAction(`В команду «${team.name}» добавлено место участника`);
  }

  function removeTeamMember(teamId: number, memberIndex: number) {
    const team = teams.find((item) => item.id === teamId);

    if (!team) return;

    if (team.members.length <= 1) {
      alert("Нельзя удалить последнее место. Оставьте хотя бы одно поле участника.");
      return;
    }

    updateTeam(teamId, {
      members: team.members.filter((_, index) => index !== memberIndex),
    });
    logAction(`Из команды «${team.name}» удалено место участника`);
  }

  function distributeTeamsRandomly() {
    if (teams.length !== 15 || rooms.length !== 3) {
      alert("Для распределения необходимо ровно 15 команд и 3 аудитории.");
      return;
    }

    const shuffled = shuffleArray(teams);
    const distributed = shuffled.map((team, index) => ({
      ...team,
      room: rooms[Math.floor(index / 5)].id,
    }));

    setTeams(distributed);
    setRoundOneConfirmed(false);
    resetRoomSelection(1);
    logAction("Создано случайное распределение первого этапа");
  }

  // ВТОРОЕ РАСПРЕДЕЛЕНИЕ

  function createRoundTwoDraft() {
    if (!roundOneConfirmed) {
      alert("Сначала завершите и подтвердите первое распределение.");
      return;
    }

    if (teams.length !== 15 || rooms.length !== 3) {
      alert("Для второго распределения необходимо ровно 15 команд и 3 аудитории.");
      return;
    }

    const shuffled = shuffleArray(teams);
    const draft = shuffled.map((team, index) => ({
      ...team,
      room: rooms[Math.floor(index / 5)].id,
    }));

    setRoundTwoTeams(draft);
    setRoundTwoConfirmed(false);
    logAction("Создан черновик второго распределения");
  }

  function confirmRoundTwo() {
    const sameTeamSet = roundTwoTeams.length === teams.length &&
      teams.every((team) => roundTwoTeams.some((draftTeam) => draftTeam.id === team.id));

    if (!sameTeamSet) {
      alert("Список команд изменился после создания черновика. Создайте новое распределение.");
      return;
    }

    const validationTeams = roundTwoTeams.map((draftTeam) => {
      const currentTeam = teams.find((team) => team.id === draftTeam.id);
      return currentTeam
        ? { ...draftTeam, name: currentTeam.name, members: currentTeam.members }
        : draftTeam;
    });
    const issues = getDistributionIssues(validationTeams, rooms);

    if (issues.length) {
      alert("Нельзя подтвердить распределение.\n\n" + issues.join("\n"));
      return;
    }

    if (!window.confirm("Подтвердить второе распределение? После подтверждения редактирование будет заблокировано.")) return;

    setRoundTwoTeams(validationTeams);
    setRoundTwoConfirmed(true);
    resetRoomSelection(2);
    logAction("Второе распределение подтверждено");
  }

  function confirmRoundOne() {
    const issues = getDistributionIssues(teams, rooms);

    if (issues.length) {
      alert("Нельзя подтвердить распределение.\n\n" + issues.join("\n"));
      return;
    }

    if (!window.confirm("Подтвердить первое распределение? После подтверждения редактирование будет заблокировано.")) return;

    setRoundOneConfirmed(true);
    resetRoomSelection(1);
    logAction("Первое распределение подтверждено");
  }

  // КАТАСТРОФЫ

  function addCatastrophe() {
    if (!newCatastropheName.trim()) {
      alert("Введите название сценария.");
      return;
    }

    const id =
      Math.max(0, ...catastrophes.map((item) => item.id)) + 1;

    setCatastrophes((current) => [
      ...current,
      {
        id,
        name: newCatastropheName.trim(),
        description: newCatastropheDescription.trim(),
      },
    ]);

    logAction(`Добавлена катастрофа «${newCatastropheName.trim()}»`);

    setNewCatastropheName("");
    setNewCatastropheDescription("");
  }

  function assignCatastrophe(
    roomId: string,
    game: number,
    catastropheId: number
  ) {
    if (confirmedCatastropheGames.includes(game)) {
      alert(`Назначения для игры ${game} уже подтверждены. Сначала разблокируйте их.`);
      return;
    }

    if (!catastropheId) {
      setAssignments((current) =>
        current.filter(
          (item) => !(item.roomId === roomId && item.game === game)
        )
      );
      return;
    }

    const alreadyUsed = assignments.some(
      (item) =>
        item.game === game &&
        item.catastropheId === catastropheId &&
        item.roomId !== roomId
    );

    if (alreadyUsed) {
      alert("Этот сценарий уже назначен другой аудитории в этой игре.");
      return;
    }

    setAssignments((current) => [
      ...current.filter(
        (item) => !(item.roomId === roomId && item.game === game)
      ),
      { roomId, game, catastropheId },
    ]);

    const name = catastrophes.find(
      (item) => item.id === catastropheId
    )?.name;

    logAction(
      `Сценарий «${name ?? "Неизвестно"}» назначен аудитории ${roomId}, игра ${game}`
    );
  }

  function getCatastropheGameIssues(game: number) {
    const gameAssignments = assignments.filter((item) => item.game === game);
    const issues: string[] = [];

    if (rooms.length !== 3) {
      issues.push(`Для игры нужны ровно 3 аудитории. Сейчас: ${rooms.length}.`);
    }

    rooms.forEach((room) => {
      if (!gameAssignments.some((item) => item.roomId === room.id)) {
        issues.push(`Для аудитории «${room.name}» не назначен сценарий.`);
      }
    });

    const assignedIds = gameAssignments.map((item) => item.catastropheId);
    if (new Set(assignedIds).size !== assignedIds.length) {
      issues.push("Один и тот же сценарий назначен более чем одной аудитории.");
    }

    if (gameAssignments.length !== 3) {
      issues.push(`Должно быть 3 назначения. Сейчас: ${gameAssignments.length}.`);
    }

    return issues;
  }

  function confirmCatastropheGame(game: number) {
    const issues = getCatastropheGameIssues(game);
    if (issues.length) {
      alert("Нельзя подтвердить сценарии этой игры.\n\n" + issues.join("\n"));
      return;
    }

    if (!window.confirm(`Подтвердить назначение сценариев для игры ${game}? После этого изменения будут заблокированы.`)) {
      return;
    }

    setConfirmedCatastropheGames((current) =>
      current.includes(game) ? current : [...current, game]
    );
    logAction(`Назначение сценариев для игры ${game} подтверждено`);
  }

  function unlockCatastropheGame(game: number) {
    if (!window.confirm(`Разблокировать назначение сценариев для игры ${game}?`)) {
      return;
    }

    setConfirmedCatastropheGames((current) => current.filter((item) => item !== game));
    logAction(`Назначение сценариев для игры ${game} разблокировано`);
  }

  // ФИНАЛ

  function toggleFinalist(teamId: number, checked: boolean) {
    if (finalReady) return;

    const selectedTeam = teams.find((team) => team.id === teamId);
    if (!selectedTeam) return;

    if (checked && finalTeams.length >= 8) {
      alert("В финал можно выбрать не более 8 команд.");
      return;
    }

    setFinalTeams((current) => checked
      ? [...current.filter((team) => team.id !== teamId), selectedTeam]
      : current.filter((team) => team.id !== teamId)
    );
    setSuperFinalTeams([]);
    logAction(checked
      ? `Команда «${selectedTeam.name}» добавлена в состав финала`
      : `Команда «${selectedTeam.name}» исключена из состава финала`);
  }

  function confirmFinal() {
    const uniqueTeamIds = new Set(finalTeams.map((team) => team.id));
    const currentTeamIds = new Set(teams.map((team) => team.id));
    if (finalTeams.length !== 8 || uniqueTeamIds.size !== 8 ||
        finalTeams.some((team) => !currentTeamIds.has(team.id))) {
      alert("Для финала необходимо выбрать 8 разных команд, которые есть в текущем списке.");
      return;
    }

    const currentTeamsById = new Map(teams.map((team) => [team.id, team]));
    setFinalTeams(finalTeams.map((team) => currentTeamsById.get(team.id)!));
    setFinalReady(true);
    logAction("Состав финала подтверждён");
  }

  function prepareSuperFinal() {
    if (!finalReady) {
      alert("Сначала подтвердите состав финала.");
      return;
    }

    const selected = finalTeams
      .slice(0, 2)
      .concat(finalTeams.slice(4, 6));

    setSuperFinalTeams(selected);
    logAction("Сформирован предварительный состав суперфинала");
  }

  const activeTimer = timers[selectedRoom] ?? {
    seconds: 300,
    running: false,
    phase: 0,
  };

  const currentPhase = PHASES[activeTimer.phase] ?? PHASES[0];
  const currentRoundTeams = roundTwoConfirmed && roundTwoTeams.length ? roundTwoTeams : teams;

  // ОБЗОР

  function renderOverview() {
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</p>
            <h1>Обзор</h1>
            <p className="muted">
              Общее состояние TSUL Law Arena
            </p>
          </div>

          <span className="status-pill">Система активна</span>
        </div>

        <div className="stats-grid">
          <StatCard
            label="Команды"
            value={teams.length}
            detail="В системе"
          />
          <StatCard
            label="Аудитории"
            value={rooms.length}
            detail="Игровые зоны"
          />
          <StatCard
            label="Катастрофы"
            value={catastrophes.length}
            detail="Сценарии"
          />
          <StatCard
            label="Голосование"
            value={votingOpen ? "Открыто" : "Закрыто"}
            detail="Текущий статус"
          />
        </div>

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Состояние аудиторий</h2>
              <p className="muted">
                Текущие таймеры и ответственные ведущие
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => setActivePage("Аудитории")}
            >
              Управление аудиториями
            </button>
          </div>

          <div className="room-grid">
            {rooms.map((room) => {
              const timer = timers[room.id];

              return (
                <div className="room-card" key={room.id}>
                  <div className="room-card-top">
                    <span className="room-number">{room.id}</span>

                    <span
                      className={
                        timer?.running ? "mini-status live" : "mini-status"
                      }
                    >
                      {timer?.running ? "Идёт игра" : "Ожидание"}
                    </span>
                  </div>

                  <h3>{room.name}</h3>

                  <p className="muted">
                    Ведущий: {room.host || "Не назначен"}
                  </p>

                  <div className="room-timer">
                    {formatTime(timer?.seconds ?? 300)}
                  </div>

                  <p className="muted small">
                    {PHASES[timer?.phase ?? 0]?.name ?? "Катастрофа"}
                  </p>

                  <button
                    className="secondary-button full-width"
                    onClick={() => {
                      setSelectedRoom(room.id);
                      setActivePage("Таймер");
                    }}
                  >
                    Открыть таймер
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Последние действия</h2>
              <p className="muted">Журнал активности системы</p>
            </div>

            <button
              className="text-button"
              onClick={() => setActivePage("История")}
            >
              Вся история →
            </button>
          </div>

          <div className="activity-list">
            {history.slice(0, 5).map((item, index) => (
              <div className="activity-item" key={`${item}-${index}`}>
                {item}
              </div>
            ))}
          </div>
        </section>
      </>
    );
  }

  // КОМАНДЫ

  async function copyTeamPin(pin: string) {
    try {
      await navigator.clipboard.writeText(pin);
      alert("Код скопирован.");
    } catch {
      window.prompt("Скопируйте код команды:", pin);
    }
  }

  function renderTeams() {
    const filteredTeams = teams.filter((team) => {
      const matchesSearch = team.name
        .toLowerCase()
        .includes(teamSearch.toLowerCase());

      const matchesRoom =
        teamRoomFilter === "all" || team.room === teamRoomFilter;

      return matchesSearch && matchesRoom;
    });

    const totalMembers = teams.reduce(
      (sum, team) => sum + getFilledMemberCount(team),
      0
    );
    const completeTeams = teams.filter(isTeamComplete).length;
    const incompleteTeams = teams.filter((team) => !isTeamComplete(team));

    return (
      <>
        <PageHeading
          title="Команды"
          subtitle="Управление командами, участниками и распределением по аудиториям"
        />

        <div className="stats-grid">
          <StatCard
            label="Всего команд"
            value={teams.length}
            detail="Зарегистрировано"
          />

          <StatCard
            label="Участники"
            value={totalMembers}
            detail="Заполненные имена"
          />

          <StatCard
            label="Полный состав"
            value={completeTeams}
            detail="Команд из 3 участников"
          />

          <StatCard
            label="Нужно заполнить"
            value={incompleteTeams.length}
            detail="Команд с неполным составом"
          />
        </div>

        {incompleteTeams.length > 0 ? (
          <div className="notice">
            <strong>Проверьте состав команд.</strong>
            <p>
              Для участия в игре в каждой команде должны быть указаны ФИО
              ровно трёх участников. Не заполнено:{" "}
              {incompleteTeams.map((team) => team.name).join(", ")}.
            </p>
          </div>
        ) : (
          <div className="notice">
            Все команды заполнены: в каждой указаны три участника.
          </div>
        )}

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Добавить команду</h2>
              <p className="muted">
                Создайте новую команду и назначьте ей аудиторию.
              </p>
            </div>
          </div>

          <div className="form-row">
            <input
              value={newTeamName}
              onChange={(event) => setNewTeamName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") addTeam();
              }}
              placeholder="Название команды"
            />

            <select
              value={newTeamRoom}
              onChange={(event) => setNewTeamRoom(event.target.value)}
            >
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>

            <button className="primary-button" onClick={addTeam}>
              + Добавить команду
            </button>
          </div>
        </section>

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Список команд</h2>
              <p className="muted">
                Показано: {filteredTeams.length} из {teams.length}
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => {
                if (
                  window.confirm(
                    "Случайно распределить все команды по аудиториям?"
                  )
                ) {
                  distributeTeamsRandomly();
                }
              }}
            >
              Случайное распределение
            </button>
          </div>

          <div className="team-filters">
            <input
              value={teamSearch}
              onChange={(event) => setTeamSearch(event.target.value)}
              placeholder="Поиск команды..."
            />

            <select
              value={teamRoomFilter}
              onChange={(event) => setTeamRoomFilter(event.target.value)}
            >
              <option value="all">Все аудитории</option>

              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>

          {filteredTeams.length === 0 ? (
            <div className="empty-state">
              <h3>Команды не найдены</h3>
              <p className="muted">
                Измените поисковый запрос или выберите другую аудиторию.
              </p>
            </div>
          ) : (
            <div className="team-management-grid">
              {filteredTeams.map((team) => (
                <div className="team-management-card" key={team.id}>
                  <div className="team-card-heading">
                    <div>
                      <span className="eyebrow">
                        КОМАНДА №{String(team.id).padStart(2, "0")}
                      </span>

                      <h3>{team.name || "Без названия"}</h3>
                      <span className={isTeamComplete(team) ? "status-pill" : "warning-pill"}>
                        {isTeamComplete(team) ? "Состав заполнен" : "Состав не завершён"}
                      </span>
                    </div>

                    <button
                      className="danger-button"
                      onClick={() => deleteTeam(team.id)}
                    >
                      Удалить
                    </button>
                  </div>

                  <div className="team-edit-field">
                    <label>Название команды</label>

                    <input
                      value={team.name}
                      onChange={(event) =>
                        updateTeam(team.id, {
                          name: event.target.value,
                        })
                      }
                      placeholder="Введите название"
                    />
                  </div>

                  <div className="team-edit-field">
                    <label>Игровая аудитория</label>

                    <select
                      value={team.room}
                      onChange={(event) =>
                        updateTeam(team.id, {
                          room: event.target.value,
                        })
                      }
                    >
                      {rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          {room.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="team-members-heading">
                    <div>
                      <strong>Состав команды</strong>
                      <span>{getFilledMemberCount(team)} / 3 заполнено</span>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => addTeamMember(team.id)}
                      disabled={team.members.length >= 3}
                    >
                      + Участник
                    </button>
                  </div>

                  <div className="team-members-list">
                    {team.members.map((member, index) => (
                      <div
                        className="team-member-row"
                        key={index}
                      >
                        <span className="member-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <input
                          value={member}
                          onChange={(event) =>
                            updateTeamMember(
                              team.id,
                              index,
                              event.target.value
                            )
                          }
                          placeholder={`ФИО участника ${index + 1}`}
                        />

                        <button
                          className="remove-member-button"
                          title="Удалить участника"
                          onClick={() =>
                            removeTeamMember(team.id, index)
                          }
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="team-card-footer">
                    <span>
                      Аудитория:{" "}
                      <strong>
                        {rooms.find((room) => room.id === team.room)?.name ??
                          "Не назначена"}
                      </strong>
                    </span>

                    <span>
                      Участники:{" "}
                      <strong>{getFilledMemberCount(team)} / 3</strong>
                    </span>
                  </div>

                  <div className="team-pin-box">
                    <div>
                      <span className="eyebrow">PIN-КОД ДЛЯ ГОЛОСОВАНИЯ</span>
                      <strong className="team-pin-value">{team.pin}</strong>
                    </div>
                    <button className="secondary-button" onClick={() => void copyTeamPin(team.pin || "")}>
                      Скопировать
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel team-pin-print-area">
          <div className="section-title">
            <div>
              <h2>Карточки с кодами команд</h2>
              <p className="muted">Распечатайте и выдайте каждой команде её индивидуальный PIN-код.</p>
            </div>
            <button className="primary-button" onClick={() => window.print()}>Распечатать карточки</button>
          </div>
          <div className="team-pin-print-grid">
            {teams.map((team) => (
              <div className="team-pin-print-card" key={`pin-card-${team.id}`}>
                <span className="team-pin-brand">TSUL LAW ARENA</span>
                <span className="team-pin-caption">КАРТОЧКА КОМАНДЫ</span>
                <h3>{team.name || `Команда ${team.id}`}</h3>
                <strong className="team-pin-print-code">{team.pin}</strong>
                <span className="team-pin-footnote">Сохраните код. Он понадобится представителю команды при голосовании.</span>
              </div>
            ))}
          </div>
        </section>
        <style>{`
          .team-pin-box { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:16px; padding:14px; border:1px solid rgba(201,164,92,.35); border-radius:12px; background:rgba(201,164,92,.07); }
          .team-pin-box > div { display:flex; flex-direction:column; gap:5px; }
          .team-pin-value { font-size:20px; letter-spacing:1.5px; }
          .team-pin-print-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
          .team-pin-print-card { min-height:170px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:8px; padding:18px; border:1px dashed #9aa4b2; border-radius:12px; background:#fff; color:#17243a; }
          .team-pin-brand { font-size:11px; font-weight:800; letter-spacing:2px; }
          .team-pin-caption { color:#64748b; font-size:9px; letter-spacing:1.5px; }
          .team-pin-print-card h3 { margin:4px 0; font-size:18px; }
          .team-pin-print-code { font-size:23px; letter-spacing:2px; color:#9a742f; }
          .team-pin-footnote { max-width:220px; font-size:9px; line-height:1.4; color:#64748b; }
          @media (max-width: 900px) { .team-pin-print-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
          @media print {
            @page { size:A4; margin:12mm; }
            body * { visibility:hidden !important; }
            .team-pin-print-area, .team-pin-print-area * { visibility:visible !important; }
            .team-pin-print-area { position:absolute !important; left:0 !important; top:0 !important; width:100% !important; margin:0 !important; padding:0 !important; border:0 !important; box-shadow:none !important; background:#fff !important; }
            .team-pin-print-area .section-title button { display:none !important; }
            .team-pin-print-grid { grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:8mm !important; }
            .team-pin-print-card { min-height:58mm; break-inside:avoid; border:1px dashed #777 !important; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
          }
        `}</style>
      </>
    );
  }

  // АУДИТОРИИ

  function renderRooms() {
    return (
      <>
        <PageHeading
          title="Аудитории"
          subtitle="Настройка игровых аудиторий и ведущих"
        />

        <div className="room-grid">
          {rooms.map((room) => (
            <section className="panel" key={room.id}>
              <p className="eyebrow">АУДИТОРИЯ {room.id}</p>

              <input
                className="large-input"
                value={room.name}
                onChange={(event) =>
                  setRooms((current) =>
                    current.map((item) =>
                      item.id === room.id
                        ? { ...item, name: event.target.value }
                        : item
                    )
                  )
                }
              />

              <label>Ведущий аудитории</label>

              <input
                value={room.host}
                placeholder="ФИО ведущего"
                onChange={(event) =>
                  setRooms((current) =>
                    current.map((item) =>
                      item.id === room.id
                        ? { ...item, host: event.target.value }
                        : item
                    )
                  )
                }
              />

              <p className="muted small">
                Команд в аудитории:{" "}
                {teams.filter((team) => team.room === room.id).length}
              </p>
            </section>
          ))}
        </div>

        <button
          className="primary-button"
          onClick={() => logAction("Данные аудиторий обновлены")}
        >
          Сохранить изменения
        </button>
      </>
    );
  }

  // КАТАСТРОФЫ

  function renderCatastrophes() {
    return (
      <>
        <PageHeading
          title="Катастрофы"
          subtitle="Библиотека из шести сценариев и их ручное назначение по аудиториям"
        />

        <div className="stats-grid">
          <StatCard label="Сценарии в библиотеке" value={catastrophes.length} detail="Доступно для назначения" />
          <StatCard label="Игра 1" value={`${assignments.filter((item) => item.game === 1).length} / 3`} detail={confirmedCatastropheGames.includes(1) ? "Назначения подтверждены" : "Назначения не подтверждены"} />
          <StatCard label="Игра 2" value={`${assignments.filter((item) => item.game === 2).length} / 3`} detail={confirmedCatastropheGames.includes(2) ? "Назначения подтверждены" : "Назначения не подтверждены"} />
          <StatCard label="Подтверждено игр" value={confirmedCatastropheGames.length} detail="Из 2 игровых раундов" />
        </div>

        {catastrophes.length < 6 && (
          <div className="notice">
            В библиотеке меньше шести сценариев. Добавьте недостающие сценарии, чтобы подготовить оба игровых раунда.
          </div>
        )}

        <section className="panel">
          <h2>Добавить сценарий</h2>
          <div className="form-stack">
            <input
              value={newCatastropheName}
              onChange={(event) => setNewCatastropheName(event.target.value)}
              placeholder="Название катастрофы"
            />
            <textarea
              value={newCatastropheDescription}
              onChange={(event) => setNewCatastropheDescription(event.target.value)}
              placeholder="Описание сценария"
              rows={3}
            />
            <button className="primary-button" onClick={addCatastrophe}>
              Добавить сценарий
            </button>
          </div>
        </section>

        <div className="scenario-grid">
          {catastrophes.map((item) => (
            <section className="panel scenario-card" key={item.id}>
              <span className="scenario-number">СЦЕНАРИЙ {String(item.id).padStart(2, "0")}</span>
              <input
                className="large-input"
                value={item.name}
                onChange={(event) => setCatastrophes((current) => current.map((scenario) => scenario.id === item.id ? { ...scenario, name: event.target.value } : scenario))}
              />
              <textarea
                rows={3}
                value={item.description}
                onChange={(event) => setCatastrophes((current) => current.map((scenario) => scenario.id === item.id ? { ...scenario, description: event.target.value } : scenario))}
              />
            </section>
          ))}
        </div>

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Назначение сценариев</h2>
              <p className="muted">В каждой игре все три аудитории получают разные сценарии. Повторение между первой и второй играми допускается, если это предусмотрено организаторами.</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Аудитория</th><th>Игра 1</th><th>Игра 2</th></tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <td><strong>{room.name}</strong></td>
                    {[1, 2].map((game) => {
                      const selected = assignments.find((item) => item.roomId === room.id && item.game === game)?.catastropheId ?? "";
                      return (
                        <td key={game}>
                          <select
                            value={selected}
                            disabled={confirmedCatastropheGames.includes(game)}
                            onChange={(event) => assignCatastrophe(room.id, game, Number(event.target.value))}
                          >
                            <option value="">Не назначено</option>
                            {catastrophes.map((scenario) => (
                              <option key={scenario.id} value={scenario.id}>{scenario.name}</option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="final-groups">
            {[1, 2].map((game) => {
              const issues = getCatastropheGameIssues(game);
              const confirmed = confirmedCatastropheGames.includes(game);
              return (
                <div className="final-group" key={game}>
                  <h3>Игра {game}</h3>
                  <span className={confirmed ? "status-pill" : "warning-pill"}>{confirmed ? "Подтверждено" : "Не подтверждено"}</span>
                  {issues.length ? (
                    <ul className="muted small">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
                  ) : (
                    <p className="muted small">Все три аудитории получили разные сценарии.</p>
                  )}
                  <div className="button-row">
                    {!confirmed ? (
                      <button className="primary-button" onClick={() => confirmCatastropheGame(game)}>Подтвердить игру {game}</button>
                    ) : (
                      <button className="secondary-button" onClick={() => unlockCatastropheGame(game)}>Разблокировать</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </>
    );
  }

  // РАСПРЕДЕЛЕНИЕ

  function renderDistribution() {
    const firstIssues = getDistributionIssues(teams, rooms);
    const secondIssues = roundTwoTeams.length
      ? getDistributionIssues(roundTwoTeams, rooms)
      : ["Сначала создайте черновик второго распределения."];

    return (
      <>
        <PageHeading
          title="Распределение"
          subtitle="Управление составом аудиторий на первом и втором этапах"
        />

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Первый этап</h2>
              <p className="muted">
                15 команд · 3 аудитории · по 5 команд в каждой
              </p>
            </div>
            <span className={roundOneConfirmed ? "status-pill" : "warning-pill"}>
              {roundOneConfirmed ? "Подтверждено" : "Не подтверждено"}
            </span>
          </div>

          <div className="button-row">
            <button
              className="secondary-button"
              disabled={roundOneConfirmed}
              onClick={() => {
                if (window.confirm("Случайно распределить 15 команд по трём аудиториям? Текущее распределение будет заменено.")) {
                  distributeTeamsRandomly();
                }
              }}
            >
              Перемешать случайным образом
            </button>
            <button
              className="primary-button"
              disabled={roundOneConfirmed}
              onClick={confirmRoundOne}
            >
              Подтвердить первое распределение
            </button>
            {roundOneConfirmed && (
              <button
                className="text-button"
                onClick={() => {
                  if (window.confirm("Разблокировать первое распределение для изменений?")) {
                    setRoundOneConfirmed(false);
                    resetRoomSelection(1);
                    logAction("Первое распределение разблокировано для редактирования");
                  }
                }}
              >
                Изменить распределение
              </button>
            )}
          </div>

          {firstIssues.length > 0 ? (
            <div className="notice">
              <strong>Распределение пока нельзя подтвердить.</strong>
              <ul>
                {firstIssues.map((issue) => <li key={issue}>{issue}</li>)}
              </ul>
            </div>
          ) : (
            <div className="notice">
              Все проверки пройдены. Можно подтвердить распределение.
            </div>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Команда</th>
                  <th>Участники</th>
                  <th>Аудитория</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((team) => (
                  <tr key={team.id}>
                    <td><strong>{team.name}</strong></td>
                    <td>{getFilledMemberCount(team)} / 3</td>
                    <td>
                      <select
                        value={team.room}
                        disabled={roundOneConfirmed}
                        onChange={(event) => updateTeam(team.id, { room: event.target.value })}
                      >
                        {rooms.map((room) => (
                          <option key={room.id} value={room.id}>{room.name}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="room-grid">
            {rooms.map((room) => {
              const roomTeams = teams.filter((team) => team.room === room.id);
              return (
                <div className="room-card" key={room.id}>
                  <h3>{room.name}</h3>
                  <strong>{roomTeams.length} / 5 команд</strong>
                  {roomTeams.map((team) => (
                    <div className="team-chip" key={team.id}>{team.name}</div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Второй этап</h2>
              <p className="muted">
                Новое распределение команд после первого этапа
              </p>
            </div>
            <span className={roundTwoConfirmed ? "status-pill" : "warning-pill"}>
              {roundTwoConfirmed ? "Подтверждено" : roundTwoTeams.length ? "Черновик" : "Не создано"}
            </span>
          </div>

          <div className="button-row">
            <button
              className="secondary-button"
              disabled={roundTwoConfirmed}
              onClick={() => {
                if (window.confirm("Создать новое случайное распределение для второго этапа?")) {
                  createRoundTwoDraft();
                }
              }}
            >
              Создать случайное распределение
            </button>
            <button
              className="primary-button"
              onClick={confirmRoundTwo}
              disabled={!roundTwoTeams.length || roundTwoConfirmed}
            >
              Подтвердить второе распределение
            </button>
            {roundTwoConfirmed && (
              <button
                className="text-button"
                onClick={() => {
                  if (window.confirm("Разблокировать второе распределение для изменений?")) {
                    setRoundTwoConfirmed(false);
                    resetRoomSelection(1);
                    logAction("Второе распределение разблокировано для редактирования");
                  }
                }}
              >
                Изменить распределение
              </button>
            )}
            {!!roundTwoTeams.length && !roundTwoConfirmed && (
              <button
                className="text-button"
                onClick={() => {
                  if (window.confirm("Удалить черновик второго распределения?")) {
                    setRoundTwoTeams([]);
                    setRoundTwoConfirmed(false);
                    logAction("Черновик второго распределения удалён");
                  }
                }}
              >
                Сбросить черновик
              </button>
            )}
          </div>

          {roundTwoTeams.length > 0 && (
            <>
              {secondIssues.length > 0 ? (
                <div className="notice">
                  <strong>Распределение пока нельзя подтвердить.</strong>
                  <ul>
                    {secondIssues.map((issue) => <li key={issue}>{issue}</li>)}
                  </ul>
                </div>
              ) : (
                <div className="notice">Все проверки пройдены. Можно подтвердить распределение.</div>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Команда</th>
                      <th>Участники</th>
                      <th>Новая аудитория</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roundTwoTeams.map((team) => (
                      <tr key={team.id}>
                        <td><strong>{team.name}</strong></td>
                        <td>{getFilledMemberCount(team)} / 3</td>
                        <td>
                          <select
                            disabled={roundTwoConfirmed}
                            value={team.room}
                            onChange={(event) => {
                              setRoundTwoTeams((current) =>
                                current.map((item) => item.id === team.id
                                  ? { ...item, room: event.target.value }
                                  : item
                                )
                              );
                            }}
                          >
                            {rooms.map((room) => (
                              <option key={room.id} value={room.id}>{room.name}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="room-grid">
                {rooms.map((room) => {
                  const roomTeams = roundTwoTeams.filter((team) => team.room === room.id);
                  return (
                    <div className="room-card" key={room.id}>
                      <h3>{room.name}</h3>
                      <strong>{roomTeams.length} / 5 команд</strong>
                      {roomTeams.map((team) => (
                        <div className="team-chip" key={team.id}>{team.name}</div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </>
    );
  }

  // ТАЙМЕР

  function renderTimer() {
    return (
      <>
        <PageHeading
          title="Таймер"
          subtitle="Независимый контроль времени в каждой аудитории"
        />

        <section className="panel">
          <label>Выберите аудиторию</label>
          <select
            value={selectedRoom}
            onChange={(event) => setSelectedRoom(event.target.value)}
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>{room.name}</option>
            ))}
          </select>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginTop: 18 }}>
            <div>
              <label>Текущая игра</label>
              <select
                value={roundTwoConfirmed ? (gameByRoom[selectedRoom] ?? 2) : 1}
                onChange={(event) => setGameByRoom((current) => ({ ...current, [selectedRoom]: Number(event.target.value) }))}
              >
                <option value={1} disabled={roundTwoConfirmed}>Игра 1</option>
                <option value={2} disabled={!roundTwoConfirmed}>Игра 2</option>
              </select>
            </div>
            <div>
              <label>Команда на выступлении</label>
              <select
                value={activeTeamByRoom[selectedRoom] ?? ""}
                onChange={(event) => setActiveTeamByRoom((current) => ({ ...current, [selectedRoom]: event.target.value ? Number(event.target.value) : null }))}
              >
                <option value="">Не выбрана</option>
                {currentRoundTeams.filter((team) => team.room === selectedRoom).map((team) => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="button-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
            <button className="secondary-button" onClick={() => {
                // Preserve StackBlitz/preview query parameters while adding the participant room.
                const displayUrl = new URL(window.location.href);
                displayUrl.searchParams.set("display", selectedRoom);
                window.open(displayUrl.toString(), "_blank", "noopener,noreferrer");
              }}>
              Открыть экран участников ↗
            </button>
          </div>

          <div className="timer-display">
            <p className="eyebrow">{rooms.find((room) => room.id === selectedRoom)?.name}</p>
            <h2>{currentPhase.name}</h2>
            <div className="timer-digits">{formatTime(activeTimer.seconds)}</div>
            <span className={activeTimer.running ? "status-pill" : "warning-pill"}>
              {activeTimer.running ? "Таймер запущен" : activeTimer.seconds === 0 ? "Время истекло" : "Таймер остановлен"}
            </span>
          </div>

          <div className="button-row center">
            <button
              className="primary-button"
              onClick={() => updateTimer(selectedRoom, { running: true, endsAt: Date.now() + activeTimer.seconds * 1000 })}
              disabled={activeTimer.running || activeTimer.seconds === 0}
            >Старт</button>
            <button
              className="secondary-button"
              onClick={() => updateTimer(selectedRoom, { running: false, seconds: activeTimer.endsAt ? Math.max(0, Math.ceil((activeTimer.endsAt - Date.now()) / 1000)) : activeTimer.seconds, endsAt: undefined })}
              disabled={!activeTimer.running}
            >Пауза</button>
            <button
              className="secondary-button"
              onClick={() => {
                if (!window.confirm(`Сбросить таймер аудитории ${selectedRoom}?`)) return;
                updateTimer(selectedRoom, { seconds: currentPhase.seconds, running: false, endsAt: undefined });
                logAction(`Таймер аудитории ${selectedRoom} сброшен`);
              }}
            >Сбросить</button>
            <button
              className="secondary-button"
              onClick={() => {
                if (!window.confirm("Перейти к следующему этапу? Текущий таймер будет остановлен.")) return;
                const nextPhase = (activeTimer.phase + 1) % PHASES.length;
                updateTimer(selectedRoom, { phase: nextPhase, seconds: PHASES[nextPhase].seconds, running: false, endsAt: undefined });
                logAction(`Аудитория ${selectedRoom}: переход к этапу «${PHASES[nextPhase].name}»`);
              }}
            >Следующий этап →</button>
          </div>
          <p className="muted small">
            При достижении 00:00 таймер автоматически останавливается и подаёт звуковой сигнал. Переход к следующему этапу выполняется только после подтверждения ведущего.
          </p>
        </section>

        <section className="panel">
          <h2>Таймеры всех аудиторий</h2>
          <div className="room-grid">
            {rooms.map((room) => {
              const timer = timers[room.id] || { seconds: 0, running: false, phase: 0 };
              const phase = PHASES[timer.phase] || PHASES[0];
              return (
                <button
                  type="button"
                  className="room-card"
                  key={room.id}
                  onClick={() => setSelectedRoom(room.id)}
                  style={{ textAlign: "left", cursor: "pointer", border: room.id === selectedRoom ? "2px solid var(--gold, #c9a44c)" : undefined }}
                >
                  <h3>{room.name}</h3>
                  <div className="timer-digits" style={{ fontSize: "2rem" }}>{formatTime(timer.seconds)}</div>
                  <strong>{phase.name}</strong>
                  <p className="muted small">{timer.running ? "Идёт отсчёт" : timer.seconds === 0 ? "Время истекло" : "Остановлен"}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <h2>Этапы игры</h2>
          <div className="phase-list">
            {PHASES.map((phase, index) => (
              <button
                className={index === activeTimer.phase ? "phase-item active" : "phase-item"}
                key={phase.name}
                onClick={() => {
                  if (!window.confirm(`Установить этап «${phase.name}»? Текущий отсчёт остановится.`)) return;
                  updateTimer(selectedRoom, { phase: index, seconds: phase.seconds, running: false, endsAt: undefined });
                  logAction(`Аудитория ${selectedRoom}: установлен этап «${phase.name}»`);
                }}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{phase.name}</strong>
                <span>{formatTime(phase.seconds)}</span>
              </button>
            ))}
          </div>
          <p className="muted small">
            Таймеры аудиторий работают независимо друг от друга. Состояние сохраняется в браузере после обновления страницы.
          </p>
        </section>
      </>
    );
  }

  // СЕРВЕРНОЕ ГОЛОСОВАНИЕ

  async function votingApi(path: string, options: RequestInit = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { "content-type": "application/json", ...(options.headers || {}) },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Не удалось выполнить запрос.");
    return payload;
  }

  function adminHeaders() {
    return { Authorization: `Bearer ${adminToken.trim()}` };
  }

  async function syncVotingTeams() {
    if (!adminToken.trim()) throw new Error("Введите ключ администратора.");
    if (roundTwoConfirmed && !roundTwoTeams.length) {
      throw new Error(language === "uz" ? "Tasdiqlangan ikkinchi taqsimot topilmadi. Uni qaytadan yarating." : "Подтверждённое второе распределение не найдено. Создайте его заново.");
    }
    if (!roundTwoConfirmed && !roundOneConfirmed) {
      throw new Error(language === "uz" ? "Avval «Taqsimlash» sahifasida jamoalar taqsimotini tasdiqlang." : "Сначала подтвердите распределение команд на странице «Распределение».");
    }
    const issues = getDistributionIssues(currentRoundTeams, rooms);
    if (issues.length) {
      throw new Error((language === "uz" ? "Ovoz berishni ochib bo‘lmaydi. Avval taqsimotni tekshiring:\n" : "Нельзя открыть голосование. Сначала проверьте распределение:\n") + issues.map((issue) => translateText(issue, language)).join("\n"));
    }
    return votingApi("/api/admin/sync", {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({
        teams: currentRoundTeams.map(({ id, name, room, pin }) => ({ id, name, room, pin })),
        roomIds: rooms.map((room) => room.id),
      }),
    });
  }

  async function adminVotingAction(action: "open" | "close" | "results") {
    try {
      setVotingMessage("Выполняется запрос...");
      sessionStorage.setItem("law-arena-admin-token", adminToken.trim());
      if (action === "open") await syncVotingTeams();
      const result = await votingApi(`/api/admin/rooms/${encodeURIComponent(votingRoom)}/${action}`, {
        method: "POST",
        headers: adminHeaders(),
      });
      setVotingOpen(Boolean(result.open));
      if (action === "results") {
        setVotesVisible(true);
        setVotingResults(result.results || []);
        setVotingMessage(`Голосов принято: ${result.totalVotes ?? 0}`);
      } else {
        setVotesVisible(false);
        setVotingResults([]);
        setVotingMessage(action === "open" ? "Голосование открыто на сервере." : "Голосование закрыто на сервере.");
      }
      logAction(`Серверное голосование: ${action} — аудитория ${votingRoom}`);
    } catch (error) {
      setVotingMessage(error instanceof Error ? error.message : "Ошибка подключения к серверу.");
    }
  }

  async function loadParticipantVotingOptions() {
    if (!voteRoomId) return;
    setParticipantLoading(true);
    setParticipantMessage("");
    try {
      const result = await votingApi(`/api/rooms/${encodeURIComponent(voteRoomId)}/options`, {
        method: "POST",
        body: JSON.stringify({ pin: participantPin.trim() }),
      });
      setParticipantOptions(result);
      setParticipantCandidate("");
      if (!result.open) setParticipantMessage("Голосование пока закрыто.");
    } catch (error) {
      setParticipantOptions(null);
      setParticipantMessage(error instanceof Error ? error.message : "Не удалось проверить PIN-код.");
    } finally {
      setParticipantLoading(false);
    }
  }

  async function submitParticipantVote() {
    if (!voteRoomId || !participantCandidate) return;
    setParticipantLoading(true);
    try {
      const result = await votingApi(`/api/rooms/${encodeURIComponent(voteRoomId)}/vote`, {
        method: "POST",
        body: JSON.stringify({ pin: participantPin.trim(), candidateTeamId: Number(participantCandidate) }),
      });
      setParticipantOptions(null);
      setParticipantMessage(result.message || "Голос принят.");
    } catch (error) {
      setParticipantMessage(error instanceof Error ? error.message : "Не удалось отправить голос.");
    } finally {
      setParticipantLoading(false);
    }
  }

  function renderParticipantVoting() {
    return (
      <div style={{ minHeight: "100vh", background: "radial-gradient(circle at top, #183354 0%, #09182b 48%, #050d18 100%)", color: "#fff", padding: "clamp(20px, 5vw, 56px)", fontFamily: "Arial, sans-serif" }}>
        <main style={{ maxWidth: 560, margin: "8vh auto", background: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 24, padding: "clamp(24px, 5vw, 42px)" }}>
          <div style={{ color: "#e5c36e", letterSpacing: 3, fontWeight: 800 }}>TSUL LAW ARENA</div>
          <h1 style={{ fontSize: 32, marginBottom: 8 }}>Голосование команды</h1>
          <p style={{ color: "#b8c7d8" }}>Аудитория {voteRoomId}</p>
          <label style={{ display: "block", margin: "24px 0 8px" }}>PIN-код команды</label>
          <input value={participantPin} onChange={(event) => setParticipantPin(event.target.value)} placeholder="LA-001-1234" autoComplete="one-time-code" style={{ width: "100%", boxSizing: "border-box", padding: 14, borderRadius: 10, border: "1px solid #63758b", background: "#0c1b2d", color: "#fff", fontSize: 18 }} />
          <button disabled={participantLoading || !participantPin.trim()} onClick={() => void loadParticipantVotingOptions()} style={{ width: "100%", marginTop: 12, padding: 14, border: 0, borderRadius: 10, background: "#e5c36e", color: "#101827", fontWeight: 800, cursor: "pointer" }}>{participantLoading ? "Проверка..." : "Продолжить"}</button>
          {participantOptions && (
            <section style={{ marginTop: 24 }}>
              <p>Вы вошли как <strong>{participantOptions.voterTeam}</strong>.</p>
              {participantOptions.open ? (
                <>
                  <label style={{ display: "block", marginBottom: 8 }}>Выберите команду</label>
                  <select value={participantCandidate} onChange={(event) => setParticipantCandidate(event.target.value)} style={{ width: "100%", padding: 14, borderRadius: 10, background: "#0c1b2d", color: "#fff", border: "1px solid #63758b" }}>
                    <option value="">Выберите команду</option>
                    {participantOptions.candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
                  </select>
                  <button disabled={participantLoading || !participantCandidate} onClick={() => void submitParticipantVote()} style={{ width: "100%", marginTop: 12, padding: 14, border: 0, borderRadius: 10, background: "#e5c36e", color: "#101827", fontWeight: 800, cursor: "pointer" }}>Отправить голос</button>
                </>
              ) : <p>Голосование пока закрыто. Дождитесь команды ведущего.</p>}
            </section>
          )}
          {participantMessage && <p role="status" style={{ marginTop: 18, color: "#e5c36e" }}>{participantMessage}</p>}
          <p style={{ color: "#8799ad", fontSize: 12, marginTop: 28 }}>Один голос от каждой команды. За свою команду голосовать нельзя.</p>
          <div style={{ display: "flex", gap: 8, marginTop: 18 }}><button onClick={() => setLanguage("ru")}>RU</button><button onClick={() => setLanguage("uz")}>UZ</button></div>
        </main>
      </div>
    );
  }

  // ГОЛОСОВАНИЕ

  function participantVotingUrl(roomId = votingRoom) {
    const url = new URL(window.location.href);
    url.searchParams.delete("display");
    url.searchParams.set("vote", roomId);
    url.searchParams.set("lang", language);
    return url.toString();
  }

  async function copyVotingUrl() {
    const url = participantVotingUrl();
    try {
      await navigator.clipboard.writeText(url);
      setVotingMessage("Ссылка для участников скопирована.");
    } catch {
      window.prompt("Скопируйте ссылку для участников:", url);
    }
  }

  function renderVoting() {
    const participantUrl = participantVotingUrl();
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&data=${encodeURIComponent(participantUrl)}`;
    return (
      <>
        <PageHeading
          title="Голосование"
          subtitle="Управление голосованием в аудиториях"
        />

        <section className="panel">
          <label>Ключ администратора API</label>
          <input type="password" value={adminToken} onChange={(event) => setAdminToken(event.target.value)} placeholder="LAW_ARENA_ADMIN_TOKEN" autoComplete="off" />
          <p className="muted">Ключ хранится только в текущей сессии браузера. Не отправляйте его участникам и не добавляйте в репозиторий.</p>
          <p className="muted">{language === "uz" ? "Platforma sinxronizatsiyasi: " : "Синхронизация платформы: "}{serverSyncStatus === "synced" ? (language === "uz" ? "server bilan ulangan" : "с сервером") : serverSyncStatus === "loading" ? (language === "uz" ? "ulanmoqda..." : "подключение...") : serverSyncStatus === "saving" ? (language === "uz" ? "saqlanmoqda..." : "сохранение...") : serverSyncStatus === "error" ? (language === "uz" ? "xatolik" : "ошибка") : (language === "uz" ? "mahalliy rejim" : "локальный режим")}</p>

          <label>Аудитория</label>
          <select value={votingRoom} onChange={(event) => { setVotingRoom(event.target.value); setVotingResults([]); setVotesVisible(false); }}>
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
          </select>

          <div className="voting-status">
            <span className={votingOpen ? "status-pill" : "warning-pill"}>{votingOpen ? "Голосование открыто" : "Голосование закрыто"}</span>
            <h2>{votingOpen ? "Приём голосов активен" : "Ожидание запуска"}</h2>
            <p className="muted">Перед открытием список команд и PIN-коды синхронизируются с сервером. Каждая команда может проголосовать один раз за другую команду своей аудитории.</p>
          </div>

          <div className="button-row">
            <button className="primary-button" disabled={votingOpen || !adminToken.trim()} onClick={() => void adminVotingAction("open")}>Открыть голосование</button>
            <button className="secondary-button" disabled={!votingOpen || !adminToken.trim()} onClick={() => void adminVotingAction("close")}>Закрыть голосование</button>
            <button className="secondary-button" disabled={votingOpen || !adminToken.trim()} onClick={() => void adminVotingAction("results")}>Показать результаты</button>
          </div>

          <style>{`
            .voting-share { display:grid; grid-template-columns:minmax(0,1fr) 220px; gap:22px; align-items:center; margin-top:18px; padding:20px; border:1px solid var(--border); border-radius:14px; background:var(--surface-soft, rgba(127,127,127,.04)); }
            .voting-share-copy { min-width:0; }
            .voting-share-copy code { display:block; overflow-wrap:anywhere; margin:10px 0 14px; padding:12px; border-radius:9px; background:var(--surface, rgba(127,127,127,.08)); font-size:12px; }
            .voting-qr-card { display:flex; flex-direction:column; align-items:center; gap:7px; padding:12px; border-radius:12px; background:#fff; color:#152238; text-align:center; }
            .voting-qr-card img { display:block; width:180px; height:180px; object-fit:contain; }
            @media (max-width:640px) { .voting-share { grid-template-columns:1fr; } .voting-qr-card { justify-self:start; } }
          `}</style>
          <p className="muted" role="status">{votingMessage}</p>
          <div className="voting-share">
            <div className="voting-share-copy">
              <span className="eyebrow">ССЫЛКА ДЛЯ УЧАСТНИКОВ</span>
              <code>{participantUrl}</code>
              <div className="button-row">
                <button className="secondary-button" type="button" onClick={() => void copyVotingUrl()}>Скопировать ссылку</button>
                <button className="secondary-button" type="button" onClick={() => window.open(participantUrl, "_blank", "noopener,noreferrer")}>Открыть страницу</button>
              </div>
              <p className="muted small">Отсканируйте QR-код или отправьте ссылку представителям команд этой аудитории.</p>
            </div>
            <div className="voting-qr-card">
              <img src={qrImageUrl} alt={`QR-код для голосования в аудитории ${votingRoom}`} width="180" height="180" loading="lazy" />
              <strong>Аудитория {votingRoom}</strong>
              <span className="muted small">QR-код голосования</span>
            </div>
          </div>
          {votesVisible && (
            <div className="notice">
              <h3>Результаты голосования</h3>
              {votingResults.length ? votingResults.map((item) => <p key={item.teamId}>{item.teamName} — <strong>{item.votes}</strong></p>) : <p>Голосов пока нет.</p>}
            </div>
          )}
        </section>
      </>
    );
  }

  // ФИНАЛ

  function renderFinal() {
    const groupA = finalTeams.slice(0, 4);
    const groupB = finalTeams.slice(4, 8);

    return (
      <>
        <PageHeading
          title="Финал"
          subtitle="Формирование финальных групп и суперфинала"
        />

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Выбор команд-финалистов</h2>
              <p className="muted">
                Отметьте команды, которые прошли в финал по итогам предыдущих этапов. Выберите ровно 8 команд.
              </p>
            </div>

            <span className={finalReady ? "status-pill" : "warning-pill"}>
              {finalReady ? "Состав подтверждён" : `Выбрано: ${finalTeams.length} / 8`}
            </span>
          </div>

          <div className="finalist-selection-list" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, margin: "18px 0 22px" }}>
            {teams.map((team) => {
              const selected = finalTeams.some((item) => item.id === team.id);
              return (
                <label key={team.id} className="finalist-option" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", border: selected ? "1px solid var(--accent, #c9a85c)" : "1px solid var(--border, #d8dce3)", borderRadius: 10, background: selected ? "rgba(201,168,92,.10)" : "transparent", cursor: finalReady ? "not-allowed" : "pointer", opacity: finalReady ? .8 : 1 }}>
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={finalReady}
                    onChange={(event) => toggleFinalist(team.id, event.target.checked)}
                    style={{ width: 18, height: 18, accentColor: "var(--accent, #c9a85c)" }}
                  />
                  <span style={{ fontWeight: 600 }}>{team.name}</span>
                  {selected && <span style={{ marginLeft: "auto", fontSize: 12, opacity: .75 }}>В финале</span>}
                </label>
              );
            })}
          </div>

          <div className="button-row">
            <button
              className="secondary-button"
              disabled={finalReady || finalTeams.length === 0}
              onClick={() => {
                setFinalTeams([]);
                setSuperFinalTeams([]);
                logAction("Выбор команд-финалистов очищен");
              }}
            >
              Очистить выбор
            </button>

            {finalReady && (
              <button
                className="secondary-button"
                onClick={() => {
                  setFinalReady(false);
                  setSuperFinalTeams([]);
                  logAction("Состав финала разблокирован для изменений");
                }}
              >
                Изменить состав
              </button>
            )}

            <button
              className="primary-button"
              onClick={confirmFinal}
              disabled={finalTeams.length !== 8 || finalReady}
            >
              Подтвердить состав
            </button>
          </div>

          {finalTeams.length === 8 && (
            <div className="final-groups">
              <div className="final-group">
                <h3>Группа A</h3>
                {groupA.map((team) => (
                  <div className="team-chip" key={team.id}>{team.name}</div>
                ))}
              </div>
              <div className="final-group">
                <h3>Группа B</h3>
                {groupB.map((team) => (
                  <div className="team-chip" key={team.id}>{team.name}</div>
                ))}
              </div>
            </div>
          )}

          {finalTeams.length !== 8 && (
            <p className="muted small">После выбора восьми команд они автоматически распределятся: первые четыре — группа A, следующие четыре — группа B.</p>
          )}
        </section>

        <section className="panel">
          <h2>Суперфинал</h2>
          <p className="muted">
            После подтверждения состава нажмите кнопку, чтобы подготовить предварительный список: в него попадут первые две команды каждой группы. Перед утверждением сверьте его с судейскими протоколами.
          </p>

          <button
            className="primary-button"
            onClick={prepareSuperFinal}
            disabled={!finalReady}
          >
            Подготовить предварительный список
          </button>

          {superFinalTeams.length > 0 && (
            <div className="final-groups">
              <div className="final-group">
                <h3>Предварительные участники суперфинала</h3>
                {superFinalTeams.map((team) => (
                  <div className="team-chip" key={team.id}>{team.name}</div>
                ))}
              </div>
            </div>
          )}

          <p className="muted small">
            Автоматического подсчёта судейских оценок нет. Предварительный список необходимо проверить по бумажным протоколам.
          </p>
        </section>
      </>
    );
  }

  // ИСТОРИЯ

  function renderHistory() {
    return (
      <>
        <PageHeading
          title="История"
          subtitle="Журнал действий административной панели"
        />

        <section className="panel">
          <div className="section-title">
            <h2>Журнал активности</h2>

            <button
              className="danger-button"
              onClick={() => {
                if (window.confirm("Очистить историю действий?")) {
                  setHistory([]);
                }
              }}
            >
              Очистить историю
            </button>
          </div>

          {history.length ? (
            <div className="activity-list">
              {history.map((item, index) => (
                <div
                  className="activity-item"
                  key={`${item}-${index}`}
                >
                  {item}
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">История пока пуста.</p>
          )}
        </section>
      </>
    );
  }

  // НАСТРОЙКИ

  function renderSettings() {
    return (
      <>
        <PageHeading
          title="Настройки"
          subtitle="Общие параметры административной панели"
        />

        <section className="panel">
          <h2>Информация о системе</h2>

          <div className="settings-row">
            <span>Название проекта</span>
            <strong>TSUL Law Arena</strong>
          </div>

          <div className="settings-row">
            <span>Версия платформы</span>
            <strong>1.0.0 — TSUL Law Arena</strong>
          </div>

          <div className="settings-row">
            <span>Хранение данных</span>
            <strong>Серверный диск + локальный кэш</strong>
          </div>

          <div className="settings-row">
            <span>Серверная синхронизация</span>
            <strong className={serverSyncStatus === "synced" ? "status-pill" : "warning-pill"}>
              {serverSyncStatus === "synced" ? "Подключена" : serverSyncStatus === "loading" ? "Подключение..." : serverSyncStatus === "saving" ? "Сохранение..." : serverSyncStatus === "error" ? "Ошибка — проверьте ключ и сервер" : "Ожидает ключ администратора"}
            </strong>
          </div>
        </section>

        <section className="panel">
          <h2>Управление данными</h2>

          <p className="muted">
            Сброс удалит сохранённые команды, назначения сценариев,
            таймеры и историю в этом браузере.
          </p>

          <button
            className="danger-button"
            onClick={() => {
              if (
                !window.confirm(
                  "Сбросить все данные панели? Это действие нельзя отменить."
                )
              ) {
                return;
              }

              Object.keys(localStorage)
                .filter((key) => key.startsWith("law-arena-"))
                .forEach((key) => localStorage.removeItem(key));

              window.location.reload();
            }}
          >
            Сбросить данные панели
          </button>
        </section>
      </>
    );
  }

  // ОТДЕЛЬНЫЙ ЭКРАН УЧАСТНИКОВ

  function renderParticipantDisplay() {
    const room = rooms.find((item) => item.id === displayRoomId);
    const timer = timers[displayRoomId || ""] ?? { seconds: 0, running: false, phase: 0 };
    const phase = PHASES[timer.phase] ?? PHASES[0];
    const selectedGame = roundTwoConfirmed ? (gameByRoom[displayRoomId || ""] ?? 2) : 1;
    const assignment = assignments.find((item) => item.roomId === displayRoomId && item.game === selectedGame);
    const catastrophe = catastrophes.find((item) => item.id === assignment?.catastropheId);
    const activeTeam = currentRoundTeams.find((team) => team.id === activeTeamByRoom[displayRoomId || ""]);

    if (!room) {
      return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#071426", color: "white", padding: 24, textAlign: "center" }}>
        <div><h1>Аудитория не найдена</h1><p>Проверьте номер аудитории в адресе экрана.</p><a href="/" style={{ color: "#e0bd69" }}>Вернуться в панель</a></div>
      </div>;
    }

    return (
      <div style={{ minHeight: "100vh", boxSizing: "border-box", background: "radial-gradient(circle at top, #183354 0%, #09182b 48%, #050d18 100%)", color: "#fff", padding: "clamp(20px, 4vw, 56px)", fontFamily: "Arial, sans-serif", display: "flex", flexDirection: "column" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, borderBottom: "1px solid rgba(255,255,255,.16)", paddingBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 58, height: 58, border: "2px solid #d8b45e", color: "#e5c36e", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 22, borderRadius: 14 }}>LA</div>
            <div><div style={{ letterSpacing: 3, fontWeight: 800, fontSize: "clamp(16px, 2vw, 24px)" }}>TSUL LAW ARENA</div><div style={{ color: "#aebdd0", letterSpacing: 2, fontSize: 12, marginTop: 6 }}>УЧАСТНИЧЕСКИЙ ЭКРАН</div></div>
          </div>
          <div style={{ textAlign: "right" }}><div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginBottom: 10 }}><button type="button" onClick={() => setLanguage("ru")} style={{ padding: "7px 11px", borderRadius: 7, border: "1px solid rgba(255,255,255,.25)", background: language === "ru" ? "#e5c36e" : "transparent", color: language === "ru" ? "#101827" : "#fff", fontWeight: 800 }}>RU</button><button type="button" onClick={() => setLanguage("uz")} style={{ padding: "7px 11px", borderRadius: 7, border: "1px solid rgba(255,255,255,.25)", background: language === "uz" ? "#e5c36e" : "transparent", color: language === "uz" ? "#101827" : "#fff", fontWeight: 800 }}>UZ</button></div><div style={{ color: "#d8b45e", fontSize: 13, letterSpacing: 2 }}>ИГРОВАЯ ЗОНА</div><div style={{ fontSize: "clamp(24px, 3vw, 38px)", fontWeight: 800, marginTop: 4 }}>{room.name}</div></div>
        </header>

        <main className="participant-layout" style={{ flex: 1, display: "grid", gridTemplateColumns: "minmax(0, 1.1fr) minmax(300px, .9fr)", gap: "clamp(18px, 3vw, 42px)", alignItems: "stretch", padding: "clamp(24px, 5vh, 56px) 0" }}>
          <section style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 24, padding: "clamp(22px, 4vw, 48px)", display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center" }}>
            <div style={{ color: "#d8b45e", letterSpacing: 3, fontWeight: 700, fontSize: 14 }}>ТЕКУЩИЙ ЭТАП</div>
            <h1 style={{ fontSize: "clamp(28px, 4vw, 52px)", margin: "18px 0 8px" }}>{phase.name}</h1>
            <div style={{ fontSize: "clamp(76px, 13vw, 160px)", lineHeight: 1.05, fontWeight: 900, fontVariantNumeric: "tabular-nums", letterSpacing: 3, color: timer.seconds === 0 ? "#ff7777" : "#fff" }}>{formatTime(timer.seconds)}</div>
            <div style={{ display: "inline-flex", alignSelf: "center", marginTop: 22, padding: "10px 18px", borderRadius: 999, background: timer.running ? "rgba(56,189,130,.16)" : "rgba(216,180,94,.14)", color: timer.running ? "#74e0ae" : "#e8c975", fontWeight: 700 }}>{timer.running ? "ИДЁТ ИГРА" : timer.seconds === 0 ? "ВРЕМЯ ИСТЕКЛО" : "ОЖИДАНИЕ"}</div>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ flex: 1, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 24, padding: "clamp(22px, 3vw, 36px)" }}>
              <div style={{ color: "#d8b45e", letterSpacing: 2, fontSize: 13, fontWeight: 700 }}>СЦЕНАРИЙ / {`ИГРА ${selectedGame}`}</div>
              <h2 style={{ fontSize: "clamp(25px, 3vw, 40px)", margin: "18px 0 12px" }}>{catastrophe?.name || "Катастрофа не назначена"}</h2>
              <p style={{ color: "#c0ccda", fontSize: "clamp(16px, 1.6vw, 21px)", lineHeight: 1.6, margin: 0 }}>{catastrophe?.description || "Информация о сценарии появится после назначения катастрофы администратором."}</p>
            </div>
            <div style={{ background: "linear-gradient(135deg, rgba(216,180,94,.2), rgba(255,255,255,.05))", border: "1px solid rgba(216,180,94,.35)", borderRadius: 24, padding: "clamp(22px, 3vw, 36px)" }}>
              <div style={{ color: "#e6c875", letterSpacing: 2, fontSize: 13, fontWeight: 700 }}>СЕЙЧАС ВЫСТУПАЕТ</div>
              <div style={{ fontSize: "clamp(26px, 3vw, 42px)", fontWeight: 800, marginTop: 16 }}>{activeTeam?.name || "Ожидается выступление"}</div>
            </div>
          </section>
        </main>
        <footer style={{ display: "flex", justifyContent: "space-between", gap: 16, color: "#8799ad", borderTop: "1px solid rgba(255,255,255,.14)", paddingTop: 18, fontSize: 13 }}><span>TSUL LAW ARENA</span><span>Следуйте указаниям ведущего аудитории</span></footer>
        <style>{`@media (max-width: 760px) { .participant-layout { grid-template-columns: 1fr !important; } }`}</style>
      </div>
    );
  }

  // ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ

  function renderPage() {
    switch (activePage) {
      case "Обзор":
        return renderOverview();
      case "Команды":
        return renderTeams();
      case "Аудитории":
        return renderRooms();
      case "Катастрофы":
        return renderCatastrophes();
      case "Распределение":
        return renderDistribution();
      case "Таймер":
        return renderTimer();
      case "Голосование":
        return renderVoting();
      case "Финал":
        return renderFinal();
      case "История":
        return renderHistory();
      case "Настройки":
        return renderSettings();
      default:
        return renderOverview();
    }
  }

  if (isParticipantDisplay) {
    return renderParticipantDisplay();
  }
  if (isParticipantVote) {
    return renderParticipantVoting();
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">LA</div>

          <div>
            <strong>LAW ARENA</strong>
            <span>TSUL ADMIN PANEL</span>
          </div>
        </div>

        <div className="sidebar-label">УПРАВЛЕНИЕ</div>

        <nav className="navigation">
          {PAGES.map((page, index) => (
            <button
              key={page}
              className={
                activePage === page ? "nav-item active" : "nav-item"
              }
              onClick={() => setActivePage(page)}
            >
              <span className="nav-index">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span>{translateText(page, language)}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="online-dot" />

          <div>
            <strong>Главный администратор</strong>
            <span>Полный доступ</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-caption">
              TSUL LAW ARENA / CONTROL CENTER
            </span>

            <strong>{translateText(activePage, language)}</strong>
          </div>

          <div className="topbar-right">
            <div className="language-switch" role="group" aria-label="Язык интерфейса">
              <button type="button" className={`language-button ${language === "ru" ? "active" : ""}`} aria-pressed={language === "ru"} onClick={() => setLanguage("ru")}>RU</button>
              <button type="button" className={`language-button ${language === "uz" ? "active" : ""}`} aria-pressed={language === "uz"} onClick={() => setLanguage("uz")}>UZ</button>
            </div>
            <span className="topbar-date">
              {new Date().toLocaleDateString(language === "uz" ? "uz-UZ" : "ru-RU", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </span>

            <span className="admin-avatar">A</span>
          </div>
        </header>

        <div className="page-content">{renderPage()}</div>

        <footer className="app-footer">
          TSUL LAW ARENA <span>•</span> ADMINISTRATIVE CONTROL PANEL
        </footer>
      </main>
    </div>
  );
}

function PageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">TSUL LAW ARENA</p>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}