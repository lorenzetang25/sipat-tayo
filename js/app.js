// ---------- Navigation: show one section at a time ----------
const navToggle = document.getElementById("nav-toggle");
const siteNav = document.getElementById("site-nav");

function setNavOpen(open) {
  navToggle.setAttribute("aria-expanded", String(open));
}

navToggle.addEventListener("click", function () {
  setNavOpen(navToggle.getAttribute("aria-expanded") === "false");
});

navToggle.closest(".site-header").addEventListener("keydown", function (event) {
  if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    setNavOpen(false);
    navToggle.focus();
  }
});

function showSection(sectionId) {
  if (sectionId !== "players") {
    closePlayerForm();
  }
  document.querySelectorAll(".section").forEach(function (section) {
    section.classList.remove("active");
  });
  document.getElementById(sectionId).classList.add("active");

  const navSection = sectionId === "game-details" ? gameDetailsSource :
    sectionId === "team-profile" ? "standings" : sectionId;
  siteNav.querySelectorAll(".nav-link").forEach(function (link) {
    if (link.dataset.section === navSection) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
      document.getElementById("nav-current").textContent = "· " + link.textContent;
    } else {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
    }
  });

  window.scrollTo(0, 0);
}

document.querySelectorAll("[data-section]").forEach(function (item) {
  item.addEventListener("click", function () {
    const wasInMobileMenu = siteNav.contains(item) &&
      navToggle.getAttribute("aria-expanded") === "true" && navToggle.getClientRects().length > 0;
    setNavOpen(false);
    showSection(item.dataset.section);
    if (item.dataset.section === "schedule") {
      if (item.dataset.scheduleTab) {
        scheduleDate.value = "";
        activeGameStatus = item.dataset.scheduleTab;
      }
      renderSchedule();
      document.getElementById("schedule-title").focus();
    } else if (wasInMobileMenu) {
      const heading = document.getElementById(item.dataset.section).querySelector("h1, h2");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  });
});

// ---------- Home summary cards ----------
function updateSummaryCards() {
  document.getElementById("count-leagues").textContent = leagues.length;
  document.getElementById("count-teams").textContent = teams.length;
  document.getElementById("count-players").textContent = playerRecords.length;
}

// ---------- League selection ----------
let selectedLeagueId = "nba";

function getSelectedLeague() {
  return leagues.find(function (l) {
    return l.id === selectedLeagueId;
  });
}

function getSelectedTeams() {
  return teams.filter(function (team) {
    return team.leagueId === selectedLeagueId;
  });
}

function getSelectedPlayers() {
  const teamIds = getSelectedTeams().map(function (team) {
    return team.id;
  });
  return playerRecords.filter(function (player) {
    return teamIds.includes(player.teamId);
  });
}

function getTeamName(teamId) {
  const team = teams.find(function (t) {
    return t.id === teamId;
  });
  return team ? team.name : "Unknown";
}

function renderLeagueButtons() {
  const container = document.getElementById("league-buttons");
  container.innerHTML = "";

  leagues.forEach(function (league) {
    const button = document.createElement("button");
    button.className = "league-btn";
    if (league.id === selectedLeagueId) {
      button.classList.add("active");
    }
    button.textContent = league.name;
    button.addEventListener("click", function () {
      selectLeague(league.id);
    });
    container.appendChild(button);
  });
}

function renderLeagueOverview() {
  document.getElementById("league-title").textContent =
    "Selected League: " + getSelectedLeague().name;

  const teamList = document.getElementById("league-teams");
  teamList.innerHTML = "";
  getSelectedTeams().forEach(function (team) {
    const li = document.createElement("li");
    li.textContent = team.name;
    teamList.appendChild(li);
  });

  const playerList = document.getElementById("league-players");
  playerList.innerHTML = "";
  getSelectedPlayers().forEach(function (player) {
    const li = document.createElement("li");
    li.textContent = player.name + " ";
    const small = document.createElement("span");
    small.className = "muted";
    small.textContent = "(" + getTeamName(player.teamId) + ")";
    li.appendChild(small);
    playerList.appendChild(li);
  });
}

function renderLeagueLeaders() {
  document.getElementById("leaders-title").textContent =
    "League Leaders: " + getSelectedLeague().name;
  const list = document.getElementById("league-leaders");
  list.innerHTML = "";
  const leaders = getSelectedPlayers()
    .sort(function (a, b) { return b.points - a.points; })
    .slice(0, 3);

  if (leaders.length === 0) {
    const message = document.createElement("li");
    message.className = "placeholder";
    message.textContent = "No player statistics available.";
    list.appendChild(message);
  }

  leaders.forEach(function (player, index) {
    const card = document.createElement("li");
    card.className = "card";
    if (player.image) {
      const photo = document.createElement("img");
      photo.className = "leader-photo";
      photo.src = player.image;
      photo.alt = "";
      photo.addEventListener("error", function () { photo.remove(); });
      card.appendChild(photo);
    }
    const name = document.createElement("h3");
    name.textContent = "#" + (index + 1) + " " + player.name;
    card.appendChild(name);
    const team = document.createElement("p");
    team.className = "muted";
    team.textContent = getTeamName(player.teamId);
    card.appendChild(team);
    const points = document.createElement("strong");
    points.textContent = player.points.toFixed(1) + " PPG";
    card.appendChild(points);
    list.appendChild(card);
  });
}

// ---------- Player statistics ----------
function renderTeamFilter() {
  const select = document.getElementById("team-filter");
  select.innerHTML = "";

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All Teams";
  select.appendChild(allOption);

  getSelectedTeams().forEach(function (team) {
    const option = document.createElement("option");
    option.value = team.id;
    option.textContent = team.name;
    select.appendChild(option);
  });
}

function renderPlayersTable() {
  const searchText = document.getElementById("player-search").value.trim().toLowerCase();
  const teamValue = document.getElementById("team-filter").value;
  const sortValue = document.getElementById("sort-by").value;

  let list = getSelectedPlayers();

  list = list.filter(function (player) {
    return player.name.toLowerCase().includes(searchText);
  });

  if (teamValue !== "all") {
    list = list.filter(function (player) {
      return player.teamId === Number(teamValue);
    });
  }

  if (sortValue === "name") {
    list.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  } else {
    list.sort(function (a, b) {
      return b[sortValue] - a[sortValue];
    });
  }

  const tbody = document.getElementById("players-body");
  tbody.innerHTML = "";

  if (list.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="6">No players found.</td>';
    tbody.appendChild(row);
  } else {
    list.forEach(function (player) {
      const row = document.createElement("tr");
      [
        player.name, getTeamName(player.teamId), player.points.toFixed(1),
        player.rebounds.toFixed(1), player.assists.toFixed(1)
      ].forEach(function (value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      const actions = document.createElement("td");
      const buttons = document.createElement("div");
      buttons.className = "player-actions";
      buttons.appendChild(createPlayerAction("Edit", player, openPlayerForm));
      buttons.appendChild(createPlayerAction("Delete", player, deletePlayer));
      actions.appendChild(buttons);
      row.appendChild(actions);
      tbody.appendChild(row);
    });
  }

  document.getElementById("players-title").textContent =
    "Player Statistics: " + getSelectedLeague().name;
  document.getElementById("player-count").textContent =
    "Showing " + list.length + " player(s)";
}

document.getElementById("player-search").addEventListener("input", renderPlayersTable);
document.getElementById("team-filter").addEventListener("change", renderPlayersTable);
document.getElementById("sort-by").addEventListener("change", renderPlayersTable);

// ---------- Add, edit, and delete players ----------
const playerStorageKey = "sipat-tayo.players.v1";
let playerRecords = loadPlayerRecords();
let editingPlayer = null;
const playerForm = document.getElementById("player-form");
const playerStatus = document.getElementById("player-status");
const playerNameInput = document.getElementById("edit-name");
const playerTeamInput = document.getElementById("edit-team");
const playerStatFields = ["points", "rebounds", "assists"];
const addPlayerButton = document.getElementById("add-player");

function loadPlayerRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(playerStorageKey));
    return Array.isArray(saved) ? saved : players;
  } catch {
    return players;
  }
}

function savePlayerRecords(records) {
  try {
    localStorage.setItem(playerStorageKey, JSON.stringify(records));
  } catch {
    playerStatus.textContent = "Changes could not be saved. Check that browser storage is available.";
    return false;
  }
  playerRecords = records;
  updateSummaryCards();
  renderLeagueOverview();
  renderLeagueLeaders();
  renderPlayersTable();
  return true;
}

function createPlayerAction(label, player, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "league-btn";
  button.textContent = label;
  button.setAttribute("aria-label", label + " " + player.name);
  button.addEventListener("click", function () { action(player); });
  return button;
}

function openPlayerForm(player) {
  editingPlayer = player ?? null;
  document.getElementById("player-form-title").textContent = player ? "Edit Player" : "Add Player";
  playerStatus.textContent = "";
  playerNameInput.value = player?.name ?? "";
  playerTeamInput.innerHTML = "";
  getSelectedTeams().forEach(function (team) {
    const option = document.createElement("option");
    option.value = team.id;
    option.textContent = team.name;
    playerTeamInput.appendChild(option);
  });
  if (player) {
    playerTeamInput.value = String(player.teamId);
  }
  playerStatFields.forEach(function (stat) {
    document.getElementById("edit-" + stat).value = player?.[stat] ?? "";
  });
  playerForm.hidden = false;
  playerNameInput.focus();
}

function closePlayerForm() {
  playerForm.hidden = true;
  editingPlayer = null;
}

function deletePlayer(player) {
  if (!window.confirm("Delete " + player.name + "?")) {
    return;
  }
  const remaining = playerRecords.filter(function (record) { return record.id !== player.id; });
  if (savePlayerRecords(remaining)) {
    if (editingPlayer?.id === player.id) {
      closePlayerForm();
    }
    playerStatus.textContent = "Player deleted.";
    addPlayerButton.focus();
  }
}

addPlayerButton.addEventListener("click", function () { openPlayerForm(); });
document.getElementById("cancel-player").addEventListener("click", function () {
  closePlayerForm();
  addPlayerButton.focus();
});

playerForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const name = playerNameInput.value.trim();
  const teamId = Number(playerTeamInput.value);
  const [points, rebounds, assists] = playerStatFields.map(function (stat) {
    return document.getElementById("edit-" + stat).valueAsNumber;
  });
  if (!name || !getSelectedTeams().some(function (team) { return team.id === teamId; }) ||
      ![points, rebounds, assists].every(function (value) { return Number.isFinite(value) && value >= 0; })) {
    playerStatus.textContent = "Enter a name, choose a team, and use numbers of zero or higher for all stats.";
    return;
  }

  const player = {
    ...editingPlayer,
    id: editingPlayer?.id ?? Math.max(0, ...playerRecords.map(function (record) { return record.id; })) + 1,
    name, teamId, points, rebounds, assists
  };
  const updated = editingPlayer
    ? playerRecords.map(function (record) { return record.id === player.id ? player : record; })
    : [...playerRecords, player];
  if (savePlayerRecords(updated)) {
    playerStatus.textContent = editingPlayer ? "Player updated." : "Player added.";
    closePlayerForm();
    addPlayerButton.focus();
  }
});

// ---------- Team standings ----------
function calculateWinPct(team) {
  const games = team.wins + team.losses;
  if (games === 0) {
    return 0;
  }
  return team.wins / games;
}

function getStandings() {
  const list = getSelectedTeams().map(function (team) {
    return {
      ...team,
      winPct: calculateWinPct(team)
    };
  });

  list.sort(function (a, b) {
    if (b.winPct !== a.winPct) {
      return b.winPct - a.winPct;
    }
    return b.wins - a.wins;
  });

  return list;
}

function appendTeamIdentity(container, team, namePrefix = "") {
  const initials = document.createElement("span");
  initials.className = "team-mark";
  initials.setAttribute("aria-hidden", "true");
  initials.textContent = team.name.split(" ").map(function (word) {
    return word.charAt(0);
  }).join("");

  if (team.logo) {
    const logo = document.createElement("img");
    logo.className = "team-mark";
    logo.src = team.logo;
    logo.alt = "";
    logo.addEventListener("error", function () { logo.replaceWith(initials); });
    container.appendChild(logo);
  } else {
    container.appendChild(initials);
  }

  const name = document.createElement("span");
  name.textContent = namePrefix + team.name;
  container.appendChild(name);
}

function showTeamProfile(team, rank) {
  const title = document.getElementById("team-profile-title");
  title.textContent = "";
  appendTeamIdentity(title, team);
  document.getElementById("team-profile-details").textContent =
    getSelectedLeague().name + " · Rank #" + rank + " · " +
    team.wins + " wins · " + team.losses + " losses · " +
    (team.winPct * 100).toFixed(1) + "% win rate";

  const roster = getSelectedPlayers().filter(function (player) {
    return player.teamId === team.id;
  });
  const tbody = document.getElementById("team-roster-body");
  tbody.innerHTML = "";
  if (roster.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4">No roster available.</td></tr>';
  }

  roster.forEach(function (player) {
    const row = document.createElement("tr");
    [player.name, player.points, player.rebounds, player.assists].forEach(function (value) {
      const cell = document.createElement("td");
      cell.textContent = typeof value === "number" ? value.toFixed(1) : value ?? "—";
      row.appendChild(cell);
    });
    tbody.appendChild(row);
  });

  showSection("team-profile");
  title.focus();
}

function renderStandings() {
  const standings = getStandings();
  const tbody = document.getElementById("standings-body");
  tbody.innerHTML = "";

  standings.forEach(function (team, index) {
    const row = document.createElement("tr");
    if (index === 0) {
      row.className = "leader";
    }
    const rank = document.createElement("td");
    rank.className = "num";
    rank.textContent = index + 1;
    row.appendChild(rank);

    const teamCell = document.createElement("td");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "team-identity team-link";
    appendTeamIdentity(button, team);
    button.addEventListener("click", function () { showTeamProfile(team, index + 1); });
    teamCell.appendChild(button);
    row.appendChild(teamCell);

    [team.wins, team.losses, (team.winPct * 100).toFixed(1) + "%"].forEach(function (value) {
      const cell = document.createElement("td");
      cell.className = "num";
      cell.textContent = value;
      row.appendChild(cell);
    });
    tbody.appendChild(row);
  });

  document.getElementById("standings-title").textContent =
    "Team Standings: " + getSelectedLeague().name;
}

// ---------- Schedule & Results ----------
const gameDateFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", dateStyle: "medium"
});
const gameTimeFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", timeStyle: "short"
});
const scheduleTabs = Array.from(document.querySelectorAll("[data-game-status]"));
const scheduleDate = document.getElementById("schedule-date");
const scheduleGames = document.getElementById("schedule-games");
let activeGameStatus = "upcoming";

function gameDateTime(game) {
  return new Date(game.date + "T" + game.time + ":00+08:00");
}

function getLeagueGames(status) {
  const now = Date.now();
  return games.filter(function (game) {
    return game.leagueId === selectedLeagueId && game.status === status &&
      (status === "upcoming" ? gameDateTime(game) >= now : gameDateTime(game) <= now);
  }).sort(function (a, b) {
    return status === "upcoming" ? gameDateTime(a) - gameDateTime(b) : gameDateTime(b) - gameDateTime(a);
  });
}

function gameMatchup(game, showLogistics = game.status !== "final", showTipoff = showLogistics) {
  const matchup = document.createElement("div");
  matchup.className = "game-matchup";
  const isFinal = game.status === "final";

  const details = document.createElement("div");
  details.className = "game-details";
  const status = document.createElement("strong");
  status.textContent = isFinal ? "Final" : "Upcoming";
  const date = document.createElement("time");
  const tipoff = gameDateTime(game);
  if (Number.isFinite(tipoff.getTime())) {
    date.dateTime = showTipoff ? tipoff.toISOString() : game.date;
    date.textContent = gameDateFormat.format(tipoff);
    if (showTipoff) {
      date.textContent += " · " + gameTimeFormat.format(tipoff) + " PHT";
    }
  } else {
    date.textContent = "Date and time unavailable";
  }
  details.appendChild(status);
  if (showLogistics && isFinal) {
    const league = document.createElement("span");
    league.textContent = getSelectedLeague().name;
    details.appendChild(league);
  }
  details.appendChild(date);
  matchup.appendChild(details);

  const venue = document.createElement("p");
  venue.className = "muted game-venue";
  venue.textContent = game.venue || "Venue unavailable";
  if (showLogistics && isFinal) matchup.appendChild(venue);

  [
    [game.awayTeamId, game.awayScore, game.homeScore],
    [game.homeTeamId, game.homeScore, game.awayScore]
  ].forEach(function ([teamId, score, opponentScore]) {
    const winner = isFinal && score > opponentScore;
    const row = document.createElement("div");
    row.className = winner ? "team-row winner game-team" : "team-row game-team";
    const identity = document.createElement("span");
    identity.className = "team-identity";
    appendTeamIdentity(identity, teams.find(function (team) { return team.id === teamId; }));
    row.appendChild(identity);
    if (isFinal) {
      const result = document.createElement("strong");
      result.className = "game-score";
      result.textContent = winner ? score + " · Winner" : score;
      row.appendChild(result);
    }
    matchup.appendChild(row);
  });

  if (showLogistics && !isFinal) matchup.appendChild(venue);
  return matchup;
}

function renderGameCards(container, list, emptyMessage, source) {
  container.replaceChildren();
  if (!list.length) {
    const message = document.createElement("p");
    message.className = "placeholder";
    message.textContent = emptyMessage;
    container.appendChild(message);
    return;
  }
  list.forEach(function (game) {
    const card = source === "home" ? gameMatchup(game, false, true) : gameMatchup(game);
    if (game.status === "final") {
      const button = document.createElement("button");
      button.className = "league-btn game-link game-details-link";
      button.type = "button";
      button.dataset.gameId = game.id;
      button.textContent = "View Game Details";
      button.setAttribute("aria-label", "View Game Details: " +
        getTeamName(game.awayTeamId) + " at " + getTeamName(game.homeTeamId) + ", " + game.date);
      button.addEventListener("click", function () { openGameDetails(game.id, source, button); });
      card.appendChild(button);
    }
    container.appendChild(card);
  });
}

function renderHomeGames() {
  renderGameCards(document.getElementById("next-game"), getLeagueGames("upcoming").slice(0, 1),
    "No upcoming games for this league.");
  renderGameCards(document.getElementById("latest-result"), getLeagueGames("final").slice(0, 1),
    "No recent results for this league.", "home");
}

function renderSchedule() {
  document.getElementById("schedule-title").textContent =
    "Schedule & Results · " + getSelectedLeague().name;

  scheduleTabs.forEach(function (tab) {
    const selected = tab.dataset.gameStatus === activeGameStatus;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected) {
      scheduleGames.setAttribute("aria-labelledby", tab.id);
    }
  });

  const date = scheduleDate.value;
  const list = getLeagueGames(activeGameStatus).filter(function (game) {
    return !date || game.date === date;
  });
  const description = activeGameStatus === "upcoming" ? "upcoming games" : "recent results";
  renderGameCards(scheduleGames, list, "No " + description + " for this league" +
    (date ? " on this date." : "."), "schedule");
}

scheduleTabs.forEach(function (tab, index) {
  tab.addEventListener("click", function () {
    activeGameStatus = tab.dataset.gameStatus;
    renderSchedule();
  });
  tab.addEventListener("keydown", function (event) {
    const nextTabs = {
      ArrowLeft: scheduleTabs[1 - index],
      ArrowRight: scheduleTabs[1 - index],
      Home: scheduleTabs[0],
      End: scheduleTabs[1]
    };
    const nextTab = nextTabs[event.key];
    if (nextTab instanceof HTMLElement) {
      event.preventDefault();
      activeGameStatus = nextTab.dataset.gameStatus;
      renderSchedule();
      nextTab.focus();
    }
  });
});

scheduleDate.addEventListener("change", renderSchedule);
document.getElementById("schedule-clear-date").addEventListener("click", function () {
  scheduleDate.value = "";
  renderSchedule();
  scheduleDate.focus();
});

// ---------- Game Details ----------
let gameDetailsSource = "home";
let gameDetailsTrigger;
let playoffGames = [];
const gameDetailsTitle = document.getElementById("game-details-title");

function openGameDetails(gameId, source, trigger) {
  gameDetailsSource = source;
  gameDetailsTrigger = trigger;
  const game = [...games, ...playoffGames].find(function (entry) {
    return entry.id === gameId && entry.leagueId === selectedLeagueId && entry.status === "final";
  });
  const overview = document.getElementById("game-overview");
  const quarters = document.getElementById("game-quarters");
  const performers = document.getElementById("game-performers");
  quarters.replaceChildren();
  performers.replaceChildren();
  const leagueTeams = getSelectedTeams();
  const hasScore = game && [game.homeScore, game.awayScore].every(Number.isInteger) &&
    [game.homeTeamId, game.awayTeamId].every(function (id) {
      return leagueTeams.some(function (team) { return team.id === id; });
    });
  document.getElementById("game-box-score").hidden = !hasScore;

  if (hasScore) {
    overview.replaceChildren(gameMatchup(game, true));
    renderGameQuarters(game, quarters);
    renderGamePerformers(game, performers);
  } else {
    overview.textContent = "Game details are unavailable.";
  }

  showSection("game-details");
  gameDetailsTitle.focus();
}

document.getElementById("game-details-back").addEventListener("click", function () {
  showSection(gameDetailsSource);
  if (gameDetailsTrigger?.isConnected) {
    gameDetailsTrigger.focus();
  }
});

function renderGameQuarters(game, container) {
  const rows = [
    [game.awayTeamId, game.awayQuarters, game.awayScore],
    [game.homeTeamId, game.homeQuarters, game.homeScore]
  ];
  const valid = rows.every(function ([, periods, total]) {
    return Array.isArray(periods) && periods.length >= 4 &&
      periods.every(function (score) { return Number.isInteger(score) && score >= 0; }) &&
      periods.reduce(function (sum, score) { return sum + score; }, 0) === total;
  });
  if (!valid || game.homeQuarters.length !== game.awayQuarters.length) {
    container.textContent = "Quarter scores are unavailable.";
    return;
  }

  const labels = ["Team", "Q1", "Q2", "Q3", "Q4"];
  const overtimeCount = game.homeQuarters.length - 4;
  for (let i = 1; i <= overtimeCount; i++) {
    labels.push(overtimeCount === 1 ? "OT" : "OT" + i);
  }
  labels.push("Total");

  const wrap = document.createElement("div");
  wrap.className = "table-wrap";
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-labelledby", "game-quarters-title");
  const table = document.createElement("table");
  table.setAttribute("aria-labelledby", "game-quarters-title");
  const head = document.createElement("thead");
  const heading = document.createElement("tr");
  labels.forEach(function (label) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    heading.appendChild(cell);
  });
  head.appendChild(heading);
  const body = document.createElement("tbody");
  rows.forEach(function ([teamId, periods, total]) {
    const row = document.createElement("tr");
    const team = document.createElement("th");
    team.scope = "row";
    team.textContent = getTeamName(teamId);
    row.appendChild(team);
    [...periods, total].forEach(function (score) {
      const cell = document.createElement("td");
      cell.textContent = score;
      row.appendChild(cell);
    });
    body.appendChild(row);
  });
  table.append(head, body);
  wrap.appendChild(table);
  container.appendChild(wrap);
}

function renderGamePerformers(game, container) {
  // The original roster keeps historical names and teams independent of player edits.
  const performers = (game.performers ?? []).map(function (line) {
    return { ...line, player: players.find(function (player) { return player.id === line.playerId; }) };
  }).filter(function (line) {
    return [game.homeTeamId, game.awayTeamId].includes(line.player?.teamId);
  }).sort(function (a, b) { return b.points - a.points; });

  if (!performers.length) {
    container.textContent = "Top performers are unavailable.";
    return;
  }

  performers.forEach(function ({ player, points, rebounds, assists }) {
    const card = document.createElement("article");
    card.className = "card";
    if (player.image) {
      const photo = document.createElement("img");
      photo.className = "leader-photo";
      photo.src = player.image;
      photo.alt = "";
      photo.addEventListener("error", function () { photo.remove(); });
      card.appendChild(photo);
    }
    const name = document.createElement("h4");
    name.className = "performer-name";
    name.textContent = player.name;
    const team = document.createElement("p");
    team.className = "muted";
    team.textContent = getTeamName(player.teamId);
    card.append(name, team);
    if (points === performers[0].points) {
      const leader = document.createElement("strong");
      leader.className = "scoring-leader";
      leader.textContent = "Leading scorer";
      card.appendChild(leader);
    }
    const stats = document.createElement("p");
    stats.textContent = points + " PTS · " + rebounds + " REB · " + assists + " AST";
    card.appendChild(stats);
    container.appendChild(card);
  });
}

// ---------- Playoff bracket (Step 8) ----------

// Make one match: two teams, two scores, and the winner (higher score)
function makeMatch(teamA, teamB, scoreA, scoreB) {
  return {
    a: teamA,
    b: teamB,
    scoreA: scoreA,
    scoreB: scoreB,
    winner: scoreA > scoreB ? teamA : teamB
  };
}

// HTML for one team line inside a match card
function teamRowHTML(team, score, isWinner) {
  return '<div class="team-row' + (isWinner ? " winner" : "") + '">' +
    '<span class="team-identity" data-bracket-team="' + team.id + '"></span>' +
    "<strong>" + score + "</strong></div>";
}

// HTML for one match card
function matchHTML(title, match) {
  return '<div class="match"><h4>' + title + "</h4>" +
    teamRowHTML(match.a, match.scoreA, match.winner === match.a) +
    teamRowHTML(match.b, match.scoreB, match.winner === match.b) +
    '<button type="button" class="league-btn game-link game-details-link" ' +
      'data-playoff-game="' + match.gameId + '" aria-label="View Game Details: ' + title + '">' +
      "View Game Details</button>" +
    "</div>";
}

document.getElementById("bracket-area").addEventListener("click", function (event) {
  const button = event.target.closest("[data-playoff-game]");
  if (button) openGameDetails(button.dataset.playoffGame, "bracket", button);
});

function renderBracket() {
  const area = document.getElementById("bracket-area");
  const standings = getStandings();
  playoffGames = [];

  document.getElementById("bracket-title").textContent =
    "Playoff Bracket: " + getSelectedLeague().name;

  // A four-team bracket needs at least 4 teams
  if (standings.length < 4) {
    area.innerHTML = '<p class="placeholder">At least 4 teams are needed for the playoff bracket.</p>';
    return;
  }

  // Give each team its seed (rank in the standings)
  standings.forEach(function (team, index) {
    team.seed = index + 1;
  });

  const results = playoffResults[selectedLeagueId];

  // Semifinals: 1 vs 4 and 2 vs 3
  const semi1 = makeMatch(standings[0], standings[3], results.semi1.scoreA, results.semi1.scoreB);
  const semi2 = makeMatch(standings[1], standings[2], results.semi2.scoreA, results.semi2.scoreB);

  // Final: the two semifinal winners
  const final = makeMatch(semi1.winner, semi2.winner, results.final.scoreA, results.final.scoreB);

  // Pair each completed playoff game with the teams chosen by the bracket.
  playoffGames = [[semi1, results.semi1], [semi2, results.semi2], [final, results.final]]
    .map(function ([match, result]) {
      match.gameId = result.id;
      return {
        ...result, leagueId: selectedLeagueId, status: "final",
        homeTeamId: match.a.id, awayTeamId: match.b.id,
        homeScore: match.scoreA, awayScore: match.scoreB
      };
    });

  area.innerHTML =
    '<div class="round"><h3>Semifinals</h3>' +
      matchHTML("Semifinal 1", semi1) +
      matchHTML("Semifinal 2", semi2) +
    "</div>" +
    '<div class="round"><h3>Final</h3>' +
      matchHTML("Championship", final) +
    "</div>" +
    '<div class="round"><h3>Champion</h3>' +
      '<div class="champion"><div class="trophy">🏆</div>' +
      '<div class="champ-name">' + final.winner.name + "</div></div>" +
    "</div>";

  area.querySelectorAll("[data-bracket-team]").forEach(function (identity) {
    const team = standings.find(function (entry) {
      return entry.id === Number(identity.dataset.bracketTeam);
    });
    appendTeamIdentity(identity, team, "(" + team.seed + ") ");
  });
}

// ---------- Runs when a league button is clicked ----------
function selectLeague(leagueId) {
  closePlayerForm();
  playerStatus.textContent = "";
  selectedLeagueId = leagueId;
  renderLeagueButtons();
  renderLeagueOverview();
  renderLeagueLeaders();
  renderHomeGames();
  renderSchedule();
  renderTeamFilter();
  renderPlayersTable();
  renderStandings();
  renderBracket();
  if (document.getElementById("team-profile").classList.contains("active")) {
    showSection("standings");
  }
  if (document.getElementById("game-details").classList.contains("active")) {
    showSection(gameDetailsSource);
  }
}

// ---------- Start the website ----------
updateSummaryCards();
selectLeague(selectedLeagueId);
