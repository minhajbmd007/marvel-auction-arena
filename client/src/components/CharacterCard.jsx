import React from "react";
import {
  Zap,
  Shield,
  Brain,
  Swords,
  Wind,
  Dumbbell
} from "lucide-react";

import AffinityIcon from "./AffinityIcon.jsx";
import CharacterPortrait from "./CharacterPortrait.jsx";

const STATS = [
  {
    name: "Strength",
    short: "STR",
    icon: Dumbbell
  },
  {
    name: "Intelligence",
    short: "INT",
    icon: Brain
  },
  {
    name: "Speed",
    short: "SPD",
    icon: Wind
  },
  {
    name: "Durability",
    short: "DUR",
    icon: Shield
  },
  {
    name: "Energy",
    short: "ENG",
    icon: Zap
  },
  {
    name: "Fighting",
    short: "FGT",
    icon: Swords
  }
];

export function getBasePower(character) {
  if (!character?.stats) {
    return 0;
  }

  return STATS.reduce(
    (total, stat) =>
      total +
      (Number(character.stats[stat.name]) || 0),
    0
  );
}

export function getTeamCounts(
  squad = []
) {
  return squad.reduce(
    (counts, character) => {
      counts[character.team] =
        (counts[character.team] || 0) + 1;

      return counts;
    },
    {}
  );
}

export function getSquadPower(
  squad = []
) {
  const counts =
    getTeamCounts(squad);

  return Math.round(
    squad.reduce((total, character) => {
      const multiplier =
        counts[character.team] >= 3
          ? 1.15
          : 1;

      return (
        total +
        getBasePower(character) *
          multiplier
      );
    }, 0)
  );
}

export default function CharacterCard({
  character,
  compact = false,
  className = "",
  price = null,
  synergy = false
}) {
  if (!character) {
    return (
      <div className="empty-card">
        <Shield size={25} />
        <span>Empty Slot</span>
      </div>
    );
  }

  const rarity =
    character.rarity.toLowerCase();

  const affinity =
    character.affinity.toLowerCase();

  const power =
    getBasePower(character);

  if (compact) {
    return (
      <article
        className={`character-card compact-card rarity-${rarity} ${className}`}
      >
        <div className="compact-thumbnail">
          <CharacterPortrait
            character={character}
            compact
            className="compact-thumbnail-inner"
            imageClassName="compact-thumbnail-image"
            fallbackClassName="compact-thumbnail-fallback"
          />

          <div className="compact-thumbnail-badge">
            <AffinityIcon
              affinity={character.affinity}
              size={18}
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <span className="rarity-label text-[9px] font-black uppercase tracking-wider">
              {character.rarity}
            </span>

            {synergy && (
              <span className="synergy-mini">
                +15%
              </span>
            )}
          </div>

          <h4 className="truncate text-sm font-bold text-white">
            {character.name}
          </h4>

          <p className="truncate text-[11px] text-slate-400">
            {character.team}
            {" "}
            ·
            {" "}
            {character.affinity}
          </p>
        </div>

        <div className="text-right">
          <div className="rarity-label text-lg font-black">
            {power}
          </div>

          <div className="text-[9px] text-slate-500">
            PWR
          </div>

          {price !== null && (
            <div className="text-xs font-bold text-green-400">
              ${price}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`character-card rarity-${rarity} ${className}`}
    >
      <div className="character-card-heading">
        <span className="rarity-label">
          {character.rarity}
        </span>

        <span
          className={`affinity-pill affinity-${affinity}`}
        >
          {character.affinity}
        </span>
      </div>

      <div
        className={`character-art affinity-${affinity}`}
      >
        <CharacterPortrait
          character={character}
          priority
          className="portrait-stage"
          imageClassName="portrait-stage-image"
          fallbackClassName="portrait-stage-fallback"
        />

        <div className="portrait-overlay-top" />
        <div className="portrait-overlay-bottom" />
        <div className="portrait-vignette" />
        <div className="art-grid" />

        <div className="art-ring ring-outer" />
        <div className="art-ring ring-inner" />

        <div className="affinity-badge">
          <AffinityIcon
            affinity={character.affinity}
            size={34}
          />
        </div>

        <span className="art-team-label">
          {character.team}
        </span>

        <span className="art-corner art-corner-top" />
        <span className="art-corner art-corner-bottom" />
      </div>

      <div className="character-card-body">
        <h3 className="character-name">
          {character.name}
        </h3>

        <p className="character-alias">
          {character.alias}
        </p>

        <div className="power-banner">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-slate-400">
              Base Power
            </span>

            <div className="rarity-label text-3xl font-black leading-none">
              {power}
            </div>
          </div>

          <Zap
            size={27}
            className="rarity-label"
          />
        </div>

        <div className="character-stats">
          {STATS.map(
            ({
              name,
              short,
              icon: Icon
            }) => {
              const value =
                character.stats[name];

              return (
                <div
                  className="stat-row"
                  key={name}
                  title={`${name}: ${value}/100`}
                >
                  <Icon
                    size={13}
                    className="text-slate-400"
                  />

                  <span className="stat-label">
                    {short}
                  </span>

                  <div className="stat-track">
                    <div
                      className="stat-fill"
                      style={{
                        width: `${value}%`
                      }}
                    />
                  </div>

                  <span className="stat-value">
                    {value}
                  </span>
                </div>
              );
            }
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
          <span className="meta-chip">
            {character.team}
          </span>

          <span
            className={`meta-chip affinity-chip affinity-${affinity}`}
          >
            {character.affinity}
          </span>

          {synergy && (
            <span className="synergy-mini">
              Team Synergy +15%
            </span>
          )}
        </div>

        {price !== null && (
          <div className="mt-3 border-t border-white/10 pt-3">
            <span className="font-bold text-green-400">
              Purchased for ${price}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}