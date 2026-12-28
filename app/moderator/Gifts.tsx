"use client";
import { useState } from "react";

const COLS = [["stage", "Stage"], ["sender", "Sender"], ["recipient", "Recipient"], ["photo", "Photo link"], ["drawn", "Draw date"], ["submitted", "Submit date"]];
export type GiftRow = { giver_id: string; sender: string; recipient: string; submitted_at: string | null; photo_token: string | null };

export default function Gifts({ gifts, total, act }: { gifts: GiftRow[]; total: number; act: (b: object) => Promise<boolean> }) {
  const [cols, setCols] = useState(COLS.map((c) => c[0]));
  return (
    <>
      <p>Drawn {gifts.length}/{total}. Submitted {gifts.filter((g) => g.submitted_at).length}/{total}.</p>
      <div className="card">
        <h2>Export to Excel</h2>
        {COLS.map(([k, label]) => (
          <label key={k} className="chip">
            <input type="checkbox" checked={cols.includes(k)} onChange={() => setCols(cols.includes(k) ? cols.filter((c) => c !== k) : [...cols, k])} /> {label}
          </label>
        ))}
        <button disabled={!cols.length} onClick={() => { location.href = `/api/export?cols=${COLS.map((c) => c[0]).filter((k) => cols.includes(k))}`; }}>Download Excel</button>
      </div>
      <h2>Who gives to whom</h2>
      {gifts.map((g) => (
        <div key={g.giver_id} className="card">
          <p><b>{g.sender}</b> gives to <b>{g.recipient}</b>. {g.submitted_at ? "Submitted" : "Not submitted"}</p>
          {g.photo_token && <>
            <a href={`/api/photo/${g.photo_token}`} target="_blank"><img className="thumb" src={`/api/photo/${g.photo_token}`} alt={`${g.sender} to ${g.recipient}`} /></a>
            <button onClick={() => confirm("Delete this photo and reopen submission?") && act({ action: "resetphoto", id: g.giver_id })}>Reset photo</button>
            <button onClick={() => confirm("Old links stop working. Continue?") && act({ action: "newlink", id: g.giver_id })}>Cancel old link</button>
          </>}
        </div>
      ))}
    </>
  );
}
