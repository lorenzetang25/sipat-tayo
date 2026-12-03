import React, { useEffect, useRef, useState } from "react";
import { fields, formValue, labels } from "./fields.js";

export default function RecordDialog({ mode, entity, record, teams, onClose, onSave }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(record.status ?? "upcoming");
  const name = entity === "teams" ? "team" : entity === "players" ? "player" : "game";
  useEffect(() => {
    const modal = dialog.current;
    const viewport = window.visualViewport;
    const fitViewport = () => {
      modal.style.setProperty("--admin-dialog-viewport", viewport.height + "px");
      modal.style.setProperty("--admin-dialog-center", viewport.offsetTop + viewport.height / 2 + "px");
    };
    modal.showModal();
    if (viewport) {
      fitViewport();
      viewport.addEventListener("resize", fitViewport);
      viewport.addEventListener("scroll", fitViewport);
    }
    return () => {
      viewport?.removeEventListener("resize", fitViewport);
      viewport?.removeEventListener("scroll", fitViewport);
      modal.close();
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const input = Object.fromEntries(new FormData(event.currentTarget));
      for (const [key, , type] of fields[entity]) {
        if (!(key in input)) continue;
        if (type === "periods") input[key] = input[key].trim() ? input[key].split(",").map((value) => value.trim()) : [];
        if (type === "datetime-local") input[key] += ":00+08:00";
      }
      await onSave(input);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby="admin-dialog-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={submit}>
        <h2 id="admin-dialog-title">{mode} {name}</h2>
        <div className="admin-dialog-body">
        {mode === "Delete" ? <p>Delete {record.name ?? "this game"}? This action permanently removes the record.</p> :
          <div className="admin-form-grid">
            {fields[entity].map(([key, label, type = "text"]) => {
              const options = type.startsWith("team") ? teams.map((team) => [team.id, team.name]) :
                type === "conference" ? [["East", "Eastern"], ["West", "Western"]] :
                  type === "status" ? Object.entries(labels) : null;
              const value = formValue(record, key, type);
              const number = ["integer", "decimal", "score"].includes(type);
              const disabled = mode === "View" || (["score", "periods"].includes(type) && status === "upcoming");
              return <label key={key}>{label}
                {options ? <select name={key} disabled={disabled} required={type !== "team-optional"}
                  defaultValue={value || (type === "status" ? "upcoming" : "")}
                  onChange={type === "status" ? (event) => setStatus(event.target.value) : undefined}>
                  {type !== "status" && <option value="">{type === "team-optional" ? "Unassigned" : "Select"}</option>}
                  {options.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                </select> :
                  <input name={key} type={number ? "number" : ["url", "datetime-local"].includes(type) ? type : "text"}
                    defaultValue={value} disabled={disabled} step={number ? (type === "decimal" ? "any" : 1) : undefined}
                    min={number ? 0 : undefined} maxLength={250}
                    required={!["optional", "url", "periods", "integer", "decimal"].includes(type) && (type !== "score" || status === "final")} />}
              </label>;
            })}
          </div>}
        {error && <p role="alert" className="admin-error">{error}</p>}
        </div>
        <div className="admin-actions admin-dialog-actions">
          <button type="button" disabled={busy} onClick={onClose}>{mode === "View" ? "Close" : "Cancel"}</button>
          {mode !== "View" && <button type="submit" disabled={busy} className={mode === "Delete" ? "admin-danger" : "admin-primary"}>
            {busy ? "Saving..." : mode === "Delete" ? "Delete" : "Save"}
          </button>}
        </div>
      </form>
    </dialog>
  );
}
