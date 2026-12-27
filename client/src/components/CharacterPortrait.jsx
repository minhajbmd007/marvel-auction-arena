import React, {
  useEffect,
  useMemo,
  useState
} from "react";

import AffinityIcon from "./AffinityIcon.jsx";

const EXTENSIONS = [
  "webp",
  "png",
  "jpg",
  "jpeg"
];

function buildSources(character) {
  if (!character?.id) {
    return [];
  }

  return EXTENSIONS.map(
    (extension) =>
      `/characters/${character.id}.${extension}`
  );
}

export default function CharacterPortrait({
  character,
  className = "",
  imageClassName = "",
  fallbackClassName = "",
  compact = false,
  priority = false
}) {
  const sources = useMemo(
    () => buildSources(character),
    [character?.id]
  );

  const [sourceIndex, setSourceIndex] =
    useState(0);

  const [showFallback, setShowFallback] =
    useState(false);

  useEffect(() => {
    setSourceIndex(0);
    setShowFallback(false);
  }, [character?.id]);

  if (!character) {
    return (
      <div
        className={`character-portrait-shell ${className}`}
      >
        <div
          className={`character-portrait-fallback ${fallbackClassName}`}
        >
          <AffinityIcon
            affinity="Tech"
            size={compact ? 28 : 72}
          />

          <span className="portrait-fallback-label">
            Empty
          </span>
        </div>
      </div>
    );
  }

  const currentSource =
    sources[sourceIndex] || null;

  function handleError() {
    if (
      sourceIndex <
      sources.length - 1
    ) {
      setSourceIndex(
        (previous) => previous + 1
      );
      return;
    }

    setShowFallback(true);
  }

  if (
    showFallback ||
    !currentSource
  ) {
    return (
      <div
        className={`character-portrait-shell ${className}`}
      >
        <div
          className={`character-portrait-fallback ${fallbackClassName}`}
          title={`Missing portrait for ${character.name}`}
        >
          <AffinityIcon
            affinity={character.affinity}
            size={compact ? 28 : 76}
          />

          <div className="portrait-fallback-text">
            <strong>
              {character.name}
            </strong>

            <span>
              Add
              {" "}
              /characters/
              {character.id}.webp
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`character-portrait-shell ${className}`}
    >
      <img
        src={currentSource}
        alt={`${character.name} portrait`}
        className={`character-portrait-image ${imageClassName}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={handleError}
      />
    </div>
  );
}