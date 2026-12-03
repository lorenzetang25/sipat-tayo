import React from "react";
import SiteHeader from "./components/SiteHeader.jsx";
import HomePage from "./pages/HomePage.jsx";
import PlayersPage from "./pages/PlayersPage.jsx";
import StandingsPage from "./pages/StandingsPage.jsx";
import TeamProfilePage from "./pages/TeamProfilePage.jsx";
import SchedulePage from "./pages/SchedulePage.jsx";
import GameDetailsPage from "./pages/GameDetailsPage.jsx";
import PlayoffsPage from "./pages/PlayoffsPage.jsx";
import LiveNbaPage from "./pages/LiveNbaPage.jsx";
import TeamsPage from "./pages/TeamsPage.jsx";
import PredictionsPage from "./pages/PredictionsPage.jsx";
import { hasLocalChanges } from "./data/site-data.js";

export default function App() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        {hasLocalChanges() && <p className="public-data-notice">Site records include locally managed changes. Live NBA uses the official feed.</p>}
        <HomePage />
        <PlayersPage />
        <StandingsPage />
        <TeamProfilePage />
        <SchedulePage />
        <GameDetailsPage />
        <PlayoffsPage />
        <LiveNbaPage />
        <TeamsPage />
        <PredictionsPage />
      </main>
    </>
  );
}
