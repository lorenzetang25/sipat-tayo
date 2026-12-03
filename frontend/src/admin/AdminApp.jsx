import React, { useEffect, useRef, useState } from "react";
import { MenuToggle, SiteBrand } from "../components/NavigationChrome.jsx";
import { adminRequest } from "./api.js";
import { date, labels, sections, statFields } from "./fields.js";
import RecordDialog from "./RecordDialog.jsx";

const stat = (value) => value == null ? "—" : value;
const percent = (value) => value == null ? "—" : (value * 100).toFixed(1) + "%";

function Login({ onLogin, notice }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest("login", "POST", Object.fromEntries(new FormData(event.currentTarget)));
      onLogin(result.account);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="admin-login">
    <form onSubmit={signIn} className="admin-login-card">
      <SiteBrand />
      <h1>Admin Login</h1>
      {notice && <p role="status">{notice}</p>}
      <label>Username<input name="username" autoComplete="username" maxLength={80} required /></label>
      <label>Password<input name="password" type={show ? "text" : "password"} maxLength={256} autoComplete="current-password" required /></label>
      <button type="button" onClick={() => setShow(!show)}>{show ? "Hide password" : "Show password"}</button>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <button type="submit" className="admin-primary" disabled={busy}>{busy ? "Signing in..." : "Sign In"}</button>
      <a href="/">Back to Website</a>
    </form>
  </main>;
}

function AccountSettings({ account, onSaved, onExpired }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    const { confirmPassword, ...input } = Object.fromEntries(new FormData(event.currentTarget));
    if (input.newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await adminRequest("account", "PUT", input);
      onSaved();
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="admin-login-card admin-account-form" onSubmit={save}>
    {account.mustChangePassword && <p role="status">Change your temporary password to unlock the dashboard.</p>}
    <p className="muted">Role: {account.role}</p>
    <label>Username<input name="username" autoComplete="username" defaultValue={account.username} maxLength={80} required /></label>
    <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" maxLength={256} required /></label>
    <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256}
      required={account.mustChangePassword} /></label>
    <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" maxLength={256}
      required={account.mustChangePassword} /></label>
    <p className="muted">Use at least 12 characters. Saving signs out all admin sessions.</p>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <button type="submit" className="admin-primary" disabled={busy}>{busy ? "Saving..." : "Save Account"}</button>
  </form>;
}

const navIcons = { overview: "⌂", teams: "◇", players: "♙", games: "▦", standings: "≡", account: "⚙" };

function Identity({ record, entity }) {
  const url = entity === "teams" ? record.logo : record.image ?? (record.id > 0
    ? "https://cdn.nba.com/headshots/nba/latest/260x190/" + record.id + ".png" : "");
  return <span className="admin-identity">
    <span className="admin-image">{url && <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer"
      onError={(event) => { event.currentTarget.hidden = true; }} />}</span>
    <strong>{record.name}</strong>
  </span>;
}

function Overview({ data }) {
  return <>
    <div className="admin-summary">
      {Object.entries(data.counts).map(([label, count]) => <div key={label}><span>{label}</span><strong>{count}</strong></div>)}
    </div>
    <h2>Recent activity</h2>
    {data.activity.length ? <ul className="admin-activity">{data.activity.map((item) =>
      <li key={item.id}><strong>{item.action} {item.label}</strong> <span>{item.entity}</span>
        <time dateTime={item.timestamp}>{date.format(new Date(item.timestamp))} PHT</time></li>)}</ul> : <p>No administrative changes yet.</p>}
  </>;
}

function Standings({ data, teams }) {
  const [conference, setConference] = useState("East");
  const [search, setSearch] = useState("");
  const records = data.rows.filter((row) => teams.get(row.teamId)?.conference === conference &&
    teams.get(row.teamId).name.toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <p className="muted">{data.complete ? "Derived from local completed games. Unresolved ties use the verified snapshot order." :
      "Completed game coverage is incomplete. Existing NBA teams use the verified standings snapshot."}</p>
    <div className="admin-filters">
      <div className="admin-conferences" role="group" aria-label="Conference">
        {["East", "West"].map((key) => <button key={key} type="button" aria-pressed={key === conference}
          className={key === conference ? "admin-primary" : ""} onClick={() => setConference(key)}>{key}ern</button>)}
      </div>
      <label>Search teams<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    </div>
    <div className="admin-table-wrap" tabIndex={0} role="region" aria-label={conference + " standings"}>
      <table className="admin-table admin-standings">
        <colgroup><col style={{ width: "5rem" }} /><col /><col span={3} style={{ width: "5rem" }} /></colgroup>
        <thead><tr>{["Rank", "Team", "W", "L", "Win %"].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{records.map((row) => <tr key={row.teamId} className={row.rank === 1 ? "leader" : ""}>
          <td>{row.rank}</td><td><Identity record={teams.get(row.teamId)} entity="teams" /></td>
          <td>{row.wins}</td><td>{row.losses}</td><td>{percent(row.winPct)}</td>
        </tr>)}
          {!records.length && <tr><td colSpan={5}>No teams found.</td></tr>}
        </tbody>
      </table>
    </div>
  </>;
}

function Manager({ entity, records, teams, standings, onChange, onExpired }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");
  const type = entity === "teams" ? "team" : entity === "players" ? "player" : "game";
  const teamName = (id) => teams.get(id)?.name ?? "Unassigned";
  const tableRows = records.filter((record) => {
    const name = record.name ?? [teamName(record.awayTeamId), teamName(record.homeTeamId), record.venue].join(" ");
    const field = entity === "teams" ? record.conference : entity === "players" ? record.teamId ?? "unassigned" : record.status;
    return name.toLowerCase().includes(search.trim().toLowerCase()) && (!filter || String(field) === filter);
  });
  const filters = entity === "teams" ? [["East", "Eastern"], ["West", "Western"]] : entity === "players"
    ? [["unassigned", "Unassigned"], ...Array.from(teams.values(), (team) => [team.id, team.name])] : Object.entries(labels);
  const columns = entity === "teams" ? ["Team", "Abbr.", "Conference", "W", "L", "Win %"] :
    entity === "players" ? ["Player", "Team", "Jersey", "Position", "GP", ...statFields.map(([, label]) => label)] :
      ["Matchup", "Tipoff (PHT)", "Venue", "Score (Away–Home)", "Status"];

  function values(record) {
    if (entity === "teams") {
      const row = standings.get(record.id);
      return [<Identity record={record} entity={entity} />, record.abbreviation, record.conference, stat(row?.wins), stat(row?.losses), percent(row?.winPct)];
    }
    if (entity === "players") {
      return [<Identity record={record} entity={entity} />, teamName(record.teamId), stat(record.jersey), stat(record.position),
        stat(record.gamesPlayed), ...statFields.map(([key]) => stat(record[key]))];
    }
    return [teamName(record.awayTeamId) + " @ " + teamName(record.homeTeamId), date.format(new Date(record.tipoff)),
      stat(record.venue), record.homeScore != null && record.awayScore != null ? record.awayScore + "–" + record.homeScore : "—",
      labels[record.status] ?? record.status];
  }

  async function save(input) {
    const { mode, record } = dialog;
    const method = { Add: "POST", Edit: "PUT", Delete: "DELETE" }[mode];
    try {
      await adminRequest(entity + (mode === "Add" ? "" : "/" + encodeURIComponent(record.id)), method, mode === "Delete" ? undefined : input);
    } catch (error) {
      if (error.status === 401) onExpired();
      throw error;
    }
    setNotice(mode === "Delete" ? "Record deleted." : "Record saved.");
    setDialog(null);
    await onChange();
  }

  return <>
    <div className="admin-filters">
      <label>Search {entity}<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <label>{entity === "teams" ? "Conference" : entity === "players" ? "Team" : "Status"}
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">All</option>
          {filters.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <button type="button" className="admin-primary admin-add" onClick={() => setDialog({ mode: "Add", record: {} })}>+ Add {type}</button>
    </div>
    <p role="status" className="admin-notice">{notice || tableRows.length + " records"}</p>
    <div className="admin-table-wrap" tabIndex={0} role="region" aria-label={sections[entity]}>
      <table className={"admin-table admin-table-" + entity}>
        <thead><tr>{[...columns, "Actions"].map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{tableRows.map((record) => <tr key={record.id}>
          {values(record).map((value, index) => <td key={columns[index]}>{value}</td>)}
          <td><div className="admin-actions">
            <button type="button" onClick={() => setDialog({ mode: "View", record })}>View</button>
            <button type="button" className="admin-primary" onClick={() => setDialog({ mode: "Edit", record })}><span aria-hidden="true">✎</span> Edit</button>
            <button type="button" className="admin-danger" onClick={() => setDialog({ mode: "Delete", record })}><span aria-hidden="true">🗑</span> Delete</button>
          </div></td>
        </tr>)}
          {!tableRows.length && <tr><td colSpan={columns.length + 1}>No records found.</td></tr>}
        </tbody>
      </table>
    </div>
    {dialog && <RecordDialog {...dialog} entity={entity} teams={[...teams.values()]} onClose={() => setDialog(null)} onSave={save} />}
  </>;
}

export default function AdminApp() {
  const [auth, setAuth] = useState("loading");
  const [account, setAccount] = useState(null);
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState("overview");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const heading = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    adminRequest("session", "GET", undefined, controller.signal).then((result) => signedIn(result.account))
      .catch((error) => { if (error.name !== "AbortError") setAuth("signed-out"); });
    return () => controller.abort();
  }, []);

  function signedIn(profile) {
    setAccount(profile);
    setPage(profile.mustChangePassword ? "account" : "overview");
    setNotice("");
    setAuth("signed-in");
  }

  function signedOut(message = "") {
    setResult(null);
    setAccount(null);
    setNotice(message);
    setAuth("signed-out");
    setPage("overview");
    setError("");
    setMenuOpen(false);
  }

  useEffect(() => {
    if (auth !== "signed-in" || page === "account") return;
    const controller = new AbortController();
    const get = (path) => adminRequest(path, "GET", undefined, controller.signal);
    setBusy(true);
    setError("");
    const requests = page === "overview" ? [get(page)] :
      [get(page), page === "teams" ? Promise.resolve(null) : get("teams"), page === "teams" ? get("standings") : Promise.resolve(null)];
    Promise.all(requests).then(([data, teams, standings]) => setResult({ page, data, teams: teams ?? (page === "teams" ? data : []), standings }))
      .catch((failure) => {
        if (failure.name === "AbortError") return;
        if (failure.status === 401) signedOut();
        else setError(failure.message);
      })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [auth, page, revision]);

  async function logout() {
    setError("");
    try {
      await adminRequest("logout", "POST");
      signedOut();
    } catch (failure) {
      if (failure.status === 401) signedOut();
      else setError(failure.message);
    }
  }

  if (auth === "loading") return <main className="admin-login"><p role="status">Checking session...</p></main>;
  if (auth !== "signed-in") return <Login onLogin={signedIn} notice={notice} />;

  const current = result?.page === page ? result : null;
  const teams = new Map(current?.teams.map((team) => [team.id, team]));
  const standings = new Map(current?.standings?.rows.map((row) => [row.teamId, row]));
  return <div className="admin-layout">
    <header className="site-header admin-sidebar" onKeyDown={(event) => {
      if (event.key !== "Escape" || !menuOpen) return;
      setMenuOpen(false);
      event.currentTarget.querySelector(".nav-toggle").focus();
    }}>
      <SiteBrand />
      <MenuToggle aria-controls="admin-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} />
      <nav className="nav" id="admin-nav" aria-label="Admin">
        {Object.entries(sections).filter(([id]) => !account.mustChangePassword || id === "account")
          .map(([id, label]) => <button key={id} type="button" className={"nav-link" + (page === id ? " active" : "")}
          aria-current={page === id ? "page" : undefined} onClick={() => {
            setPage(id);
            setMenuOpen(false);
            heading.current?.focus({ preventScroll: true });
            window.scrollTo(0, 0);
          }}><span className="nav-icon" aria-hidden="true">{navIcons[id]}</span><span>{label}</span></button>)}
        <a className="nav-link" href="/"><span className="nav-icon" aria-hidden="true">↗</span><span>View Website</span></a>
        <button type="button" className="nav-link" onClick={() => { setMenuOpen(false); logout(); }}>
          <span className="nav-icon" aria-hidden="true">⇥</span><span>Logout</span></button>
      </nav>
    </header>
    <main className="admin-main">
      <h1 ref={heading} tabIndex={-1}>{sections[page]}</h1>
      {error && <p role="alert" className="admin-error">{error} <button type="button" onClick={() => setRevision((value) => value + 1)}>Retry</button></p>}
      {page === "account" && <AccountSettings account={account} onExpired={signedOut}
        onSaved={() => signedOut("Account updated. Sign in with your updated credentials.")} />}
      {page !== "account" && (busy || (!current && !error)) && <p role="status">Loading...</p>}
      {current && (page === "overview" ? <Overview data={current.data} /> : page === "standings" ?
        <Standings data={current.data} teams={teams} /> :
        <Manager key={page} entity={page} records={current.data} teams={teams} standings={standings}
          onChange={() => setRevision((value) => value + 1)} onExpired={signedOut} />)}
    </main>
  </div>;
}
