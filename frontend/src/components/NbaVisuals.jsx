import React, { useState } from "react";

function PhotoMark({ className, src, fallback }) {
  const [status, setStatus] = useState("loading");
  return (
    <span className={className} aria-hidden="true">
      {status !== "loaded" && fallback}
      {src && status !== "failed" && <img src={src} alt="" loading="lazy"
        data-loaded={status === "loaded"} onLoad={() => setStatus("loaded")} onError={() => setStatus("failed")} />}
    </span>
  );
}

export function TeamMark({ team }) {
  return <PhotoMark className="nba-team-mark" src={team.logo} fallback={team.abbreviation} />;
}

export function PlayerPhoto({ image, name }) {
  const initials = name.split(" ").slice(0, 2).map((part) => part[0]).join("");
  return <PhotoMark className="nba-player-photo" src={image} fallback={initials} />;
}
