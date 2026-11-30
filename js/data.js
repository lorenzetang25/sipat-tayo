// ==========================================================
// SAMPLE DATA ONLY - teams, players, and stats are made up.
// This is NOT real NBA or NBA G League data.
// ==========================================================

// LEAGUES
const leagues = [
  { id: "nba", name: "NBA" },
  { id: "gleague", name: "NBA G League" }
];

// TEAMS: each team belongs to a league (leagueId)
// wins and losses are out of 20 sample games
const teams = [
  { id: 1, name: "Bay City Kings",     leagueId: "nba", wins: 15, losses: 5 },
  { id: 2, name: "Iron Peak Wolves",   leagueId: "nba", wins: 12, losses: 8 },
  { id: 3, name: "Golden Coast Waves", leagueId: "nba", wins: 9,  losses: 11 },
  { id: 4, name: "Capital Thunder",    leagueId: "nba", wins: 6,  losses: 14 },

  { id: 5, name: "Lakeside Cranes",    leagueId: "gleague", wins: 14, losses: 6 },
  { id: 6, name: "Riverbend Bulls",    leagueId: "gleague", wins: 11, losses: 9 },
  { id: 7, name: "Northgate Foxes",    leagueId: "gleague", wins: 8,  losses: 12 },
  { id: 8, name: "Sunset Hornets",     leagueId: "gleague", wins: 7,  losses: 13 }
];

// PLAYERS: each player belongs to a team (teamId)
// points, rebounds, and assists are per-game averages
const players = [
  // NBA
  { id: 1,  name: "Marco Reyes",     teamId: 1, points: 27.4, rebounds: 5.1,  assists: 7.8 },
  { id: 2,  name: "Dante Brooks",    teamId: 1, points: 18.2, rebounds: 9.6,  assists: 2.3 },
  { id: 3,  name: "Kai Navarro",     teamId: 1, points: 12.5, rebounds: 3.2,  assists: 5.4 },
  { id: 4,  name: "Luis Santos",     teamId: 2, points: 24.9, rebounds: 6.7,  assists: 4.1 },
  { id: 5,  name: "Jamal Foster",    teamId: 2, points: 16.3, rebounds: 11.2, assists: 1.9 },
  { id: 6,  name: "Ethan Cruz",      teamId: 2, points: 10.8, rebounds: 4.0,  assists: 6.6 },
  { id: 7,  name: "Rico Dela Peña",  teamId: 3, points: 21.7, rebounds: 4.8,  assists: 8.9 },
  { id: 8,  name: "Troy Mitchell",   teamId: 3, points: 14.6, rebounds: 8.3,  assists: 2.7 },
  { id: 9,  name: "Andre Lopez",     teamId: 3, points: 9.4,  rebounds: 3.5,  assists: 3.8 },
  { id: 10, name: "Victor Ramos",    teamId: 4, points: 19.8, rebounds: 7.4,  assists: 3.3 },
  { id: 11, name: "Sean Walker",     teamId: 4, points: 13.1, rebounds: 10.5, assists: 1.4 },
  { id: 12, name: "Miguel Torres",   teamId: 4, points: 8.7,  rebounds: 2.9,  assists: 5.9 },

  // NBA G League
  { id: 13, name: "Jun Villanueva",  teamId: 5, points: 22.6, rebounds: 4.4,  assists: 7.1 },
  { id: 14, name: "Caleb Johnson",   teamId: 5, points: 15.9, rebounds: 9.8,  assists: 2.0 },
  { id: 15, name: "Paolo Garcia",    teamId: 6, points: 20.3, rebounds: 5.6,  assists: 5.2 },
  { id: 16, name: "Isaiah Carter",   teamId: 6, points: 12.4, rebounds: 10.1, assists: 1.7 },
  { id: 17, name: "Nico Mercado",    teamId: 7, points: 17.5, rebounds: 3.9,  assists: 8.2 },
  { id: 18, name: "Darius Hill",     teamId: 7, points: 11.2, rebounds: 7.7,  assists: 2.5 },
  { id: 19, name: "Joaquin Bautista",teamId: 8, points: 18.8, rebounds: 6.2,  assists: 4.6 },
  { id: 20, name: "Marcus Young",    teamId: 8, points: 9.9,  rebounds: 8.4,  assists: 1.8 }
];

// SAMPLE GAMES: demo dates are relative to today in Philippine time (UTC+8).
function sampleGameDate(daysFromToday) {
  const date = new Date(Date.now() + 8 * 60 * 60 * 1000);
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

function gameLine(playerId, points, rebounds, assists) {
  return { playerId, points, rebounds, assists };
}

const games = [
  { id: 1, leagueId: "nba", homeTeamId: 3, awayTeamId: 4, date: sampleGameDate(5), time: "19:00", venue: "Golden Coast Arena", homeScore: null, awayScore: null, status: "upcoming" },
  { id: 2, leagueId: "nba", homeTeamId: 1, awayTeamId: 2, date: sampleGameDate(2), time: "18:00", venue: "Bay City Arena", homeScore: null, awayScore: null, status: "upcoming" },
  { id: 3, leagueId: "nba", homeTeamId: 2, awayTeamId: 4, date: sampleGameDate(-4), time: "18:00", venue: "Iron Peak Arena", homeScore: 104, awayScore: 96, status: "final",
    homeQuarters: [26, 25, 24, 29], awayQuarters: [25, 23, 25, 23],
    performers: [gameLine(4, 29, 7, 5), gameLine(10, 24, 8, 4), gameLine(5, 17, 13, 2)] },
  { id: 4, leagueId: "nba", homeTeamId: 1, awayTeamId: 3, date: sampleGameDate(-1), time: "19:00", venue: "Bay City Arena", homeScore: 98, awayScore: 106, status: "final",
    homeQuarters: [23, 22, 24, 20, 9], awayQuarters: [21, 25, 20, 23, 17],
    performers: [gameLine(7, 32, 6, 10), gameLine(1, 28, 5, 8), gameLine(8, 19, 11, 3)] },
  { id: 5, leagueId: "gleague", homeTeamId: 8, awayTeamId: 7, date: sampleGameDate(6), time: "17:00", venue: "Sunset Arena", homeScore: null, awayScore: null, status: "upcoming" },
  { id: 6, leagueId: "gleague", homeTeamId: 5, awayTeamId: 6, date: sampleGameDate(1), time: "16:30", venue: "Lakeside Arena", homeScore: null, awayScore: null, status: "upcoming" },
  { id: 7, leagueId: "gleague", homeTeamId: 5, awayTeamId: 8, date: sampleGameDate(-5), time: "18:00", venue: "Lakeside Arena", homeScore: 93, awayScore: 86, status: "final",
    homeQuarters: [24, 21, 22, 26], awayQuarters: [20, 23, 21, 22],
    performers: [gameLine(13, 25, 4, 9), gameLine(19, 22, 7, 5), gameLine(14, 16, 12, 2)] },
  { id: 8, leagueId: "gleague", homeTeamId: 7, awayTeamId: 6, date: sampleGameDate(-2), time: "17:00", venue: "Northgate Arena", homeScore: 101, awayScore: 97, status: "final",
    homeQuarters: [23, 25, 24, 29], awayQuarters: [27, 22, 23, 25],
    performers: [gameLine(17, 28, 5, 11), gameLine(15, 26, 7, 6), gameLine(18, 15, 10, 3)] }
];

// PLAYOFF SAMPLE RESULTS (one set per league)
// Seeds come from the standings: Semifinal 1 = seed 1 vs seed 4,
// Semifinal 2 = seed 2 vs seed 3.
//   semi1:  scoreA = seed 1,            scoreB = seed 4
//   semi2:  scoreA = seed 2,            scoreB = seed 3
//   final:  scoreA = winner of semi 1,  scoreB = winner of semi 2
// Do NOT use equal scores (no ties in basketball).
const playoffResults = {
  nba: {
    semi1: { id: "nba-semi1", scoreA: 102, scoreB: 91, date: sampleGameDate(-8), time: "18:00", venue: "Bay City Arena",
      homeQuarters: [24, 25, 26, 27], awayQuarters: [23, 21, 22, 25],
      performers: [gameLine(1, 31, 6, 8), gameLine(10, 27, 9, 3)] },
    semi2: { id: "nba-semi2", scoreA: 98, scoreB: 104, date: sampleGameDate(-8), time: "20:00", venue: "Iron Peak Arena",
      homeQuarters: [26, 24, 21, 27], awayQuarters: [25, 27, 24, 28],
      performers: [gameLine(7, 30, 4, 9), gameLine(4, 26, 7, 6)] },
    final: { id: "nba-final", scoreA: 99, scoreB: 107, date: sampleGameDate(-6), time: "19:00", venue: "Bay City Arena",
      homeQuarters: [24, 23, 25, 27], awayQuarters: [26, 24, 28, 29],
      performers: [gameLine(7, 34, 5, 11), gameLine(1, 29, 6, 7)] }
  },
  gleague: {
    semi1: { id: "gleague-semi1", scoreA: 95, scoreB: 88, date: sampleGameDate(-9), time: "17:00", venue: "Lakeside Arena",
      homeQuarters: [23, 25, 22, 25], awayQuarters: [22, 20, 23, 23],
      performers: [gameLine(13, 27, 5, 8), gameLine(19, 24, 6, 4)] },
    semi2: { id: "gleague-semi2", scoreA: 101, scoreB: 97, date: sampleGameDate(-9), time: "19:00", venue: "Riverbend Arena",
      homeQuarters: [23, 26, 25, 27], awayQuarters: [25, 24, 21, 27],
      performers: [gameLine(15, 29, 7, 6), gameLine(17, 25, 4, 10)] },
    final: { id: "gleague-final", scoreA: 92, scoreB: 100, date: sampleGameDate(-7), time: "18:00", venue: "Lakeside Arena",
      homeQuarters: [23, 22, 24, 23], awayQuarters: [25, 24, 24, 27],
      performers: [gameLine(15, 31, 6, 7), gameLine(13, 26, 5, 9)] }
  }
};
