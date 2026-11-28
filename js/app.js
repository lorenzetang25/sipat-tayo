// ---------- Navigation: show one section at a time ----------
function showSection(sectionId) {
  document.querySelectorAll(".section").forEach(function (section) {
    section.classList.remove("active");
  });
  document.getElementById(sectionId).classList.add("active");

  document.querySelectorAll(".nav-link").forEach(function (link) {
    if (link.dataset.section === sectionId) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  window.scrollTo(0, 0);
}

document.querySelectorAll("[data-section]").forEach(function (item) {
  item.addEventListener("click", function () {
    showSection(item.dataset.section);
  });
});

// ---------- Home summary cards ----------
function updateSummaryCards() {
  document.getElementById("count-leagues").textContent = leagues.length;
  document.getElementById("count-teams").textContent = teams.length;
  document.getElementById("count-players").textContent = players.length;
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
  return players.filter(function (player) {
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
    row.innerHTML = '<td colspan="5">No players found.</td>';
    tbody.appendChild(row);
  } else {
    list.forEach(function (player) {
      const row = document.createElement("tr");
      row.innerHTML =
        "<td>" + player.name + "</td>" +
        "<td>" + getTeamName(player.teamId) + "</td>" +
        "<td>" + player.points.toFixed(1) + "</td>" +
        "<td>" + player.rebounds.toFixed(1) + "</td>" +
        "<td>" + player.assists.toFixed(1) + "</td>";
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
      id: team.id,
      name: team.name,
      wins: team.wins,
      losses: team.losses,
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

function renderStandings() {
  const standings = getStandings();
  const tbody = document.getElementById("standings-body");
  tbody.innerHTML = "";

  standings.forEach(function (team, index) {
    const row = document.createElement("tr");
    if (index === 0) {
      row.className = "leader";
    }
    row.innerHTML =
      '<td class="num">' + (index + 1) + "</td>" +
      "<td>" + team.name + "</td>" +
      '<td class="num">' + team.wins + "</td>" +
      '<td class="num">' + team.losses + "</td>" +
      '<td class="num">' + (team.winPct * 100).toFixed(1) + "%</td>";
    tbody.appendChild(row);
  });

  document.getElementById("standings-title").textContent =
    "Team Standings: " + getSelectedLeague().name;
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
    "<span>(" + team.seed + ") " + team.name + "</span>" +
    "<strong>" + score + "</strong></div>";
}

// HTML for one match card
function matchHTML(title, match) {
  return '<div class="match"><h4>' + title + "</h4>" +
    teamRowHTML(match.a, match.scoreA, match.winner === match.a) +
    teamRowHTML(match.b, match.scoreB, match.winner === match.b) +
    "</div>";
}

function renderBracket() {
  const area = document.getElementById("bracket-area");
  const standings = getStandings();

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
}

// ---------- Runs when a league button is clicked ----------
function selectLeague(leagueId) {
  selectedLeagueId = leagueId;
  renderLeagueButtons();
  renderLeagueOverview();
  renderTeamFilter();
  renderPlayersTable();
  renderStandings();
  renderBracket();
}

// ---------- Start the website ----------
updateSummaryCards();
renderLeagueButtons();
renderLeagueOverview();
renderTeamFilter();
renderPlayersTable();
renderStandings();
renderBracket();