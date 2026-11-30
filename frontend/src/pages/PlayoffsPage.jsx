import React from "react";

export default function PlayoffsPage() {
  return (
    <section id="bracket" className="section">
      <h2 className="section-title" id="bracket-title">Playoff Bracket</h2>
      <p className="placeholder" id="bracket-status">Official 2026–27 playoff matchups are not available yet.</p>
      <p className="muted bracket-scroll-help" id="bracket-scroll-help" hidden>Scroll sideways to see all rounds.</p>
      <div className="bracket-scroll" id="bracket-scroll" tabIndex="0" role="region" aria-labelledby="bracket-title" hidden
        aria-describedby="bracket-scroll-help">
        <div className="bracket" id="bracket-area"></div>
      </div>
    </section>
  );
}
