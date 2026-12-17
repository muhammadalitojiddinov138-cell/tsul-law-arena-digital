
import { useEffect, useState } from "react";

type Team = {
  id: number;
  name: string;
  members: string[];
  room: string;
};

type Room = {
  id: string;
  name: string;
};

type Props = {
  teams: Team[];
};

const rooms: Room[] = [
  { id: "01", name: "Аудитория №1" },
  { id: "02", name: "Аудитория №2" },
  { id: "03", name: "Аудитория №3" },
];

const readSecondRound = (teams: Team[]): Team[] => {
  try {
    const saved = localStorage.getItem("law-arena-round2-teams");
    return saved ? JSON.parse(saved) : teams.map((team) => ({ ...team }));
  } catch {
    return teams.map((team) => ({ ...team }));
  }
};

export default function Distribution({ teams }: Props) {
  const [activeRound, setActiveRound] = useState<"first" | "second">("first");

  const [draftTeams, setDraftTeams] = useState<Team[]>(() =>
    readSecondRound(teams)
  );

  const [confirmedTeams, setConfirmedTeams] = useState<Team[]>(() =>
    readSecondRound(teams)
  );

  const [hasConfirmed, setHasConfirmed] = useState(() =>
    localStorage.getItem("law-arena-round2-confirmed") === "true"
  );

  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!hasConfirmed) {
      setDraftTeams(teams.map((team) => ({ ...team })));
      setConfirmedTeams(teams.map((team) => ({ ...team })));
    }
  }, [teams, hasConfirmed]);

  const currentTeams = activeRound === "first"
    ? teams
    : hasConfirmed
      ? confirmedTeams
      : draftTeams;

  const updateDraftRoom = (teamId: number, roomId: string) => {
    setDraftTeams((previous) =>
      previous.map((team) =>
        team.id === teamId ? { ...team, room: roomId } : team
      )
    );
    setIsDirty(true);
  };

  const randomize = () => {
    if (teams.length !== 15) {
      alert(`Для распределения необходимо ровно 15 команд. Сейчас: ${teams.length}.`);
      return;
    }

    const shuffled = [...teams].sort(() => Math.random() - 0.5);

    const result = shuffled.map((team, index) => ({
      ...team,
      room: `0${Math.floor(index / 5) + 1}`,
    }));

    setDraftTeams(result);
    setIsDirty(true);
  };

  const confirmDistribution = () => {
    const counts = rooms.map(
      (room) => draftTeams.filter((team) => team.room === room.id).length
    );

    if (draftTeams.length !== 15 || counts.some((count) => count !== 5)) {
      alert("В каждой аудитории должно быть ровно по 5 команд.");
      return;
    }

    if (!window.confirm("Подтвердить распределение для второй игры?")) return;

    setConfirmedTeams(draftTeams.map((team) => ({ ...team })));
    setHasConfirmed(true);
    setIsDirty(false);

    localStorage.setItem(
      "law-arena-round2-teams",
      JSON.stringify(draftTeams)
    );
    localStorage.setItem("law-arena-round2-confirmed", "true");

    alert("Распределение для второй игры подтверждено.");
  };

  const resetDraft = () => {
    if (!window.confirm("Отменить изменения и вернуть последнее подтверждённое распределение?")) {
      return;
    }

    const saved = hasConfirmed ? confirmedTeams : teams;
    setDraftTeams(saved.map((team) => ({ ...team })));
    setIsDirty(false);
  };

  const resetSecondRound = () => {
    if (!window.confirm("Сбросить распределение второй игры и вернуть первоначальное?")) {
      return;
    }

    const initial = teams.map((team) => ({ ...team }));

    setDraftTeams(initial);
    setConfirmedTeams(initial);
    setHasConfirmed(false);
    setIsDirty(false);

    localStorage.removeItem("law-arena-round2-teams");
    localStorage.removeItem("law-arena-round2-confirmed");
  };

  return (
    <div className="distribution-module">
      <div className="section-heading">
        <div>
          <span className="eyebrow">УПРАВЛЕНИЕ КОМАНДАМИ</span>
          <h2>Распределение команд</h2>
          <p>Управление составом аудиторий между двумя игровыми раундами.</p>
        </div>
      </div>

      <div className="round-switcher card">
        <button
          className={`round-tab ${activeRound === "first" ? "selected" : ""}`}
          onClick={() => setActiveRound("first")}
        >
          <span>01</span>
          <div>
            <strong>Первая игра</strong>
            <small>Первоначальное распределение</small>
          </div>
        </button>

        <button
          className={`round-tab ${activeRound === "second" ? "selected" : ""}`}
          onClick={() => setActiveRound("second")}
        >
          <span>02</span>
          <div>
            <strong>Вторая игра</strong>
            <small>Перераспределение команд</small>
          </div>
          {hasConfirmed && <span className="round-confirmed">Подтверждено</span>}
        </button>
      </div>

      {activeRound === "first" ? (
        <div className="round-information card">
          <span className="eyebrow">ПЕРВОНАЧАЛЬНОЕ РАСПРЕДЕЛЕНИЕ</span>
          <h3>Команды первой игры</h3>
          <p>
            Здесь отображается первоначальное распределение команд.
            Для изменения состава команд используйте раздел «Команды».
          </p>
        </div>
      ) : (
        <>
          <div className="round-information card">
            <div className="round-information-heading">
              <div>
                <span className="eyebrow">ПЕРЕРАСПРЕДЕЛЕНИЕ</span>
                <h3>Подготовка ко второй игре</h3>
              </div>
              <span className={`assignment-state ${hasConfirmed && !isDirty ? "complete" : ""}`}>
                {hasConfirmed && !isDirty ? "Подтверждено" : "Черновик"}
              </span>
            </div>
            <p>
              Измените состав аудиторий вручную или воспользуйтесь
              случайным распределением. Каждая аудитория должна получить
              пять команд.
            </p>
          </div>

          <div className="distribution-actions">
            <button className="button button-primary" onClick={randomize}>
              Перемешать случайно
            </button>

            <button className="button button-secondary" onClick={resetDraft}>
              Отменить изменения
            </button>

            <button className="button button-secondary" onClick={resetSecondRound}>
              Сбросить вторую игру
            </button>
          </div>

          {isDirty && (
            <div className="distribution-warning">
              <strong>Есть неподтверждённые изменения.</strong>
              <span>Они не вступят в силу до подтверждения.</span>
              <button className="button button-gold" onClick={confirmDistribution}>
                Подтвердить распределение
              </button>
            </div>
          )}

          {!isDirty && hasConfirmed && (
            <div className="distribution-success">
              <strong>Распределение второй игры подтверждено.</strong>
              <span>Изменения сохранены в браузере.</span>
            </div>
          )}
        </>
      )}

      <div className="distribution-grid">
        {rooms.map((room) => {
          const roomTeams = currentTeams.filter(
            (team) => team.room === room.id
          );

          return (
            <div className="card distribution-card" key={room.id}>
              <div className="distribution-room-heading">
                <div>
                  <span className="room-number">{room.id}</span>
                  <h3>{room.name}</h3>
                </div>
                <span className={`phase-count ${roomTeams.length !== 5 ? "count-warning" : ""}`}>
                  {roomTeams.length} / 5 команд
                </span>
              </div>

              {roomTeams.map((team) => (
                <div className="distribution-team" key={team.id}>
                  <div className="distribution-team-name">
                    <strong>{team.name}</strong>
                    <span>{team.members.length} участника</span>
                  </div>

                  {activeRound === "second" && (
                    <select
                      value={team.room}
                      onChange={(event) =>
                        updateDraftRoom(team.id, event.target.value)
                      }
                    >
                      {rooms.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.id}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ))}

              {roomTeams.length === 0 && (
                <p className="empty-room">В этой аудитории пока нет команд.</p>
              )}
            </div>
          );
        })}
      </div>

      {activeRound === "second" && (
        <div className="distribution-footnote">
          <strong>Важно:</strong> после подтверждения составы аудиторий
          второй игры сохраняются отдельно от первоначального распределения.
          Это позволяет сохранить историю первой игры.
        </div>
      )}
    </div>
  );
}
