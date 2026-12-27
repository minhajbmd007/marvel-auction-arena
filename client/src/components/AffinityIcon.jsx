import React from "react";

const COLORS = {
  Tech: "#38bdf8",
  Mystic: "#c084fc",
  Cosmic: "#facc15",
  Mutant: "#4ade80",
  Street: "#fb923c"
};

export const AFFINITY_COUNTERS = {
  Mystic: "Tech",
  Tech: "Mutant",
  Mutant: "Street",
  Street: "Cosmic",
  Cosmic: "Mystic"
};

export default function AffinityIcon({
  affinity,
  size = 40,
  className = ""
}) {
  const color =
    COLORS[affinity] || "#94a3b8";

  let emblem;

  switch (affinity) {
    case "Tech":
      emblem = (
        <>
          <rect
            x="18"
            y="18"
            width="28"
            height="28"
            rx="4"
          />
          <rect
            x="25"
            y="25"
            width="14"
            height="14"
            rx="2"
          />
          <path
            d="M24 10v8M32 10v8M40 10v8
               M24 46v8M32 46v8M40 46v8
               M10 24h8M10 32h8M10 40h8
               M46 24h8M46 32h8M46 40h8"
          />
        </>
      );
      break;

    case "Mystic":
      emblem = (
        <>
          <circle cx="32" cy="32" r="23" />
          <path d="M32 10L51 43H13Z" />
          <path d="M32 54L13 21H51Z" />
          <circle cx="32" cy="32" r="6" />
        </>
      );
      break;

    case "Cosmic":
      emblem = (
        <>
          <path
            d="M32 6L38 25L58 32
               L38 39L32 58L26 39
               L6 32L26 25Z"
            fill={color}
            fillOpacity="0.15"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="29"
            ry="12"
            transform="rotate(-35 32 32)"
          />
          <circle
            cx="49"
            cy="15"
            r="3"
            fill={color}
          />
        </>
      );
      break;

    case "Mutant":
      emblem = (
        <>
          <circle cx="32" cy="32" r="24" />
          <path
            d="M18 18L46 46
               M46 18L18 46"
            strokeWidth="7"
          />
          <circle cx="32" cy="32" r="4" />
        </>
      );
      break;

    case "Street":
      emblem = (
        <>
          <path
            d="M17 54V34L13 28
               V20Q13 16 18 16
               Q23 16 23 20V13
               Q23 9 28 9
               Q33 9 33 13V11
               Q33 7 38 7
               Q43 7 43 12V16
               Q43 12 48 13
               Q52 14 52 19
               V34L43 45V54Z"
            fill={color}
            fillOpacity="0.12"
          />
          <path
            d="M23 20V29
               M33 13V28
               M43 16V28
               M17 35L29 27
               Q36 23 39 30
               L31 37"
          />
        </>
      );
      break;

    default:
      emblem = (
        <>
          <circle cx="32" cy="32" r="24" />
          <path d="M32 18V46M18 32H46" />
        </>
      );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role="img"
      aria-label={`${affinity} affinity`}
      style={{
        color,
        filter: `drop-shadow(0 0 7px ${color}55)`
      }}
    >
      {emblem}
    </svg>
  );
}