"use client";
import { useState } from "react";
import type { Tr } from "../../lib/ar";

const COLS = [["stage", "Stage"], ["sender", "Sender"], ["recipient", "Recipient"], ["photo", "Photo link"], ["drawn", "Draw date"], ["submitted", "Submit date"]];
export type GiftRow = { giver_id: string; sender: string; recipient: string; submitted_at: string | null; photo_token: string | null };

export default function Gifts({ gifts, total, act, t }: { gifts: GiftRow[]; total: number; act: (b: object) => Promise<boolean>; t: Tr }) {
  const [cols, setCols] = useState(COLS.map((c) => c[0]));
  return (
    <>
      <p>{t("Drawn")} {gifts.length}/{total}. {t("Submitted")} {gifts.filter((g) => g.submitted_at).length}/{total}.</p>
      <div className="card">
        <h2>{t("Export to Excel")}</h2>
        <div className="chips">{COLS.map(([k, label]) => (
          <button type="button" key={k} className="toggle" aria-pressed={cols.includes(k)} onClick={() => setCols(cols.includes(k) ? cols.filter((c) => c !== k) : [...cols, k])}>{cols.includes(k) ? "✓ " : ""}{t(label)}</button>
        ))}</div>
        <button disabled={!cols.length} onClick={() => { location.href = `/api/export?cols=${COLS.map((c) => c[0]).filter((k) => cols.includes(k))}`; }}>{t("Download Excel")}</button>
      </div>
      <h2>{t("Who gives to whom")}</h2>
      {gifts.map((g) => (
        <div key={g.giver_id} className="card">
          <p><b>{g.sender}</b> {t("gives to")} <b>{g.recipient}</b>. {t(g.submitted_at ? "Submitted" : "Not submitted")}</p>
          {g.photo_token && <>
            <a href={`/api/photo/${g.photo_token}`} target="_blank"><img className="thumb" src={`/api/photo/${g.photo_token}`} alt={`${g.sender} to ${g.recipient}`} /></a>
            <button onClick={() => confirm(t("Delete this photo and reopen submission?")) && act({ action: "resetphoto", id: g.giver_id })}>{t("Reset photo")}</button>
            <button onClick={() => confirm(t("Old links stop working. Continue?")) && act({ action: "newlink", id: g.giver_id })}>{t("Cancel old link")}</button>
          </>}
        </div>
      ))}
    </>
  );
}
