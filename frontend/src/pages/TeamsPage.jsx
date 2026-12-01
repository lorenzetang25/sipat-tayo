import React from "react";
import { teams } from "../data/basketball.js";
import { TeamMark } from "../components/NbaVisuals.jsx";
import { navigate } from "../features/nba-view.js";

export default function TeamsPage() {
  return (
    <section id="teams" className="section">
      <h2 className="section-title">NBA Teams</h2>
      {["East", "West"].map((conference) => (
        <section className="team-directory" key={conference}>
          <h3>{conference === "East" ? "Eastern" : "Western"} Conference</h3>
          <div className="cards">
            {teams.filter((team) => team.conference === conference).map((team) => (
              <button className="card nba-directory-team" type="button" key={team.id}
                onClick={(event) => navigate({ teamId: team.id, trigger: event.currentTarget })}>
                <TeamMark team={team} />
                <span><strong>{team.name}</strong><small>{team.division} · {team.wins}–{team.losses}</small></span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
