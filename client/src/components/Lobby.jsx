import React, {
  useEffect,
  useState
} from "react";

import {
  Bot,
  Crown,
  Copy,
  Check,
  Users,
  UserPlus,
  Trash2,
  Settings2,
  Play,
  LogOut,
  Wallet,
  Timer,
  Shield,
  Link2
} from "lucide-react";

export default function Lobby({
  room,
  me,
  action,
  busy,
  connected,
  onLeave
}) {
  const isHost = room.hostId === me.id;

  const [settings, setSettings] = useState({
    ...room.settings
  });

  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    setSettings({
      ...room.settings
    });
  }, [
    room.settings.startingBudget,
    room.settings.squadSize,
    room.settings.bidTimer
  ]);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = setTimeout(
      () => setCopied(false),
      2000
    );

    return () => clearTimeout(timeout);
  }, [copied]);

  const inviteUrl = new URL(
    window.location.pathname,
    window.location.origin
  );

  inviteUrl.searchParams.set(
    "room",
    room.code
  );

  const inviteLink = inviteUrl.toString();

  async function copyInvite() {
    setCopyError(false);

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          inviteLink
        );
      } else {
        const element =
          document.createElement("textarea");

        element.value = inviteLink;
        element.style.position = "fixed";
        element.style.opacity = "0";

        document.body.appendChild(element);
        element.select();

        const success =
          document.execCommand("copy");

        element.remove();

        if (!success) {
          throw new Error("Copy failed");
        }
      }

      setCopied(true);
    } catch {
      setCopyError(true);
    }
  }

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: Number(value)
    }));
  }

  const settingsChanged =
    settings.startingBudget !==
      room.settings.startingBudget ||
    settings.squadSize !==
      room.settings.squadSize ||
    settings.bidTimer !==
      room.settings.bidTimer;

  const validSettings =
    Number.isInteger(settings.startingBudget) &&
    settings.startingBudget >= 5 &&
    settings.startingBudget <= 100 &&
    Number.isInteger(settings.squadSize) &&
    settings.squadSize >= 1 &&
    settings.squadSize <= 8 &&
    Number.isInteger(settings.bidTimer) &&
    settings.bidTimer >= 5 &&
    settings.bidTimer <= 60;

  const everyoneReady = room.players.every(
    (player) =>
      player.isBot || player.connected
  );

  const canStart =
    connected &&
    !busy &&
    !settingsChanged &&
    room.players.length >= 2 &&
    everyoneReady;

  async function saveSettings(event) {
    event.preventDefault();

    if (!validSettings) {
      return;
    }

    await action(
      "room:settings",
      settings
    );
  }

  return (
    <main className="page-container animate-enter">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            Multiplayer Headquarters
          </div>

          <h1 className="display-title">
            GAME LOBBY
          </h1>

          <p className="text-slate-400">
            Assemble your rivals. Prepare for the draft.
          </p>
        </div>

        <button
          className="btn btn-secondary"
          onClick={onLeave}
          disabled={busy || !connected}
        >
          <LogOut size={17} />
          Leave Room
        </button>
      </div>

      <section className="panel invite-panel">
        <div>
          <p className="eyebrow">
            Private Room Code
          </p>

          <div className="room-code">
            {room.code}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-300">
            <Link2 size={16} />
            Invite your friends
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="field min-w-0 flex-1 text-sm"
              value={inviteLink}
              readOnly
              aria-label="Room invitation link"
              onFocus={(event) =>
                event.target.select()
              }
            />

            <button
              className="btn btn-primary"
              onClick={copyInvite}
            >
              {copied ? (
                <Check size={17} />
              ) : (
                <Copy size={17} />
              )}

              {copied
                ? "Copied!"
                : "Copy Invite Link"}
            </button>
          </div>

          {copyError && (
            <p className="mt-2 text-sm text-amber-400">
              Select the invitation link and copy it manually.
            </p>
          )}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section className="panel">
          <div className="section-heading">
            <div className="flex items-center gap-2">
              <Users
                size={21}
                className="text-sky-400"
              />

              <h2>Players</h2>
            </div>

            <span className="small-tag">
              {room.players.length}/5
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {room.players.map(
              (player, index) => (
                <div
                  key={player.id}
                  className={`lobby-player ${
                    player.id === me.id
                      ? "lobby-player-me"
                      : ""
                  }`}
                >
                  <span className="text-xs font-bold text-slate-500">
                    {String(index + 1).padStart(
                      2,
                      "0"
                    )}
                  </span>

                  <div className="player-avatar">
                    {player.isBot ? (
                      <Bot size={23} />
                    ) : (
                      player.name
                        .slice(0, 2)
                        .toUpperCase()
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="truncate">
                        {player.name}
                      </strong>

                      {player.id === me.id && (
                        <span className="small-tag text-sky-400">
                          YOU
                        </span>
                      )}

                      {room.hostId ===
                        player.id && (
                        <span className="flex items-center gap-1 text-xs text-yellow-400">
                          <Crown size={13} />
                          HOST
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-400">
                      {player.isBot
                        ? "AI-controlled player"
                        : player.connected
                          ? "Connected"
                          : "Reconnecting..."}
                    </p>
                  </div>

                  {isHost && player.isBot ? (
                    <button
                      className="icon-btn text-red-400"
                      title="Remove AI bot"
                      aria-label={`Remove ${player.name}`}
                      disabled={busy || !connected}
                      onClick={() =>
                        action("room:removeBot", {
                          playerId: player.id
                        })
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  ) : (
                    <span
                      className={`status-dot ${
                        player.connected
                          ? "online"
                          : "offline"
                      }`}
                    />
                  )}
                </div>
              )
            )}

            {Array.from(
              {
                length: 5 - room.players.length
              },
              (_, index) => (
                <div
                  key={`slot-${index}`}
                  className="lobby-empty-slot"
                >
                  <UserPlus size={22} />
                  Waiting for player
                </div>
              )
            )}
          </div>

          {isHost && (
            <button
              className="btn btn-secondary mt-4 w-full"
              disabled={
                busy ||
                !connected ||
                room.players.length >= 5
              }
              onClick={() =>
                action("room:addBot")
              }
            >
              <Bot size={19} />
              Add AI Bot
            </button>
          )}
        </section>

        <div className="space-y-5">
          <section className="panel">
            <div className="section-heading">
              <div className="flex items-center gap-2">
                <Settings2
                  size={21}
                  className="text-yellow-400"
                />

                <h2>Game Settings</h2>
              </div>

              {!isHost && (
                <span className="small-tag">
                  Host only
                </span>
              )}
            </div>

            <form
              className="mt-5 space-y-5"
              onSubmit={saveSettings}
            >
              <div>
                <label
                  className="field-label"
                  htmlFor="budget"
                >
                  <Wallet size={16} />
                  Starting Budget
                </label>

                <input
                  id="budget"
                  type="number"
                  className="field"
                  min="5"
                  max="100"
                  step="1"
                  value={settings.startingBudget}
                  disabled={!isHost || busy}
                  onChange={(event) =>
                    updateSetting(
                      "startingBudget",
                      event.target.value
                    )
                  }
                />

                <p className="field-hint">
                  $5–$100 per player
                </p>
              </div>

              <div>
                <label
                  className="field-label"
                  htmlFor="squadSize"
                >
                  <Shield size={16} />
                  Squad Size
                </label>

                <input
                  id="squadSize"
                  type="number"
                  className="field"
                  min="1"
                  max="8"
                  step="1"
                  value={settings.squadSize}
                  disabled={!isHost || busy}
                  onChange={(event) =>
                    updateSetting(
                      "squadSize",
                      event.target.value
                    )
                  }
                />

                <p className="field-hint">
                  1–8 characters per squad
                </p>
              </div>

              <div>
                <label
                  className="field-label"
                  htmlFor="bidTimer"
                >
                  <Timer size={16} />
                  Bid Timer
                </label>

                <input
                  id="bidTimer"
                  type="number"
                  className="field"
                  min="5"
                  max="60"
                  step="1"
                  value={settings.bidTimer}
                  disabled={!isHost || busy}
                  onChange={(event) =>
                    updateSetting(
                      "bidTimer",
                      event.target.value
                    )
                  }
                />

                <p className="field-hint">
                  5–60 seconds per character
                </p>
              </div>

              {isHost && (
                <button
                  type="submit"
                  className="btn btn-secondary w-full"
                  disabled={
                    !settingsChanged ||
                    !validSettings ||
                    busy ||
                    !connected
                  }
                >
                  <Check size={17} />

                  {settingsChanged
                    ? "Save Settings"
                    : "Settings Saved"}
                </button>
              )}
            </form>
          </section>

          <section className="panel start-panel">
            <p className="eyebrow">
              Mission Status
            </p>

            {isHost ? (
              <>
                <h2 className="mb-2 text-xl font-black">
                  READY TO DRAFT?
                </h2>

                <p className="mb-4 text-sm text-slate-400">
                  {room.players.length < 2
                    ? "Add an AI bot or invite a friend to begin."
                    : settingsChanged
                      ? "Save your updated settings before starting."
                      : !everyoneReady
                        ? "Waiting for disconnected players."
                        : "The arena is ready. Start the auction when everyone is prepared."}
                </p>

                <button
                  className="btn btn-primary btn-large w-full"
                  disabled={!canStart}
                  onClick={() =>
                    action("game:start")
                  }
                >
                  <Play
                    size={21}
                    fill="currentColor"
                  />

                  Start Auction
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3 py-3">
                <span className="loading-spinner" />

                <p className="text-slate-300">
                  Waiting for the host to start the auction.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}