"use client";
import { useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "";

export interface ClientMatch { id: string; name: string; email: string | null; phone: string | null; address: string | null; invoiceCount: number }

/** Client name field that suggests saved clients while typing. */
export default function ClientNameInput({ value, onChange, onSelect, style, colors }: {
  value: string; onChange: (name: string) => void; onSelect: (client: ClientMatch) => void; style: React.CSSProperties;
  colors: { panel: string; line: string; hover: string; text: string; muted: string };
}) {
  const [matches, setMatches] = useState<ClientMatch[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0); // a slow answer must not replace a newer one

  function type(name: string) {
    onChange(name);
    if (timer.current) clearTimeout(timer.current);
    const turn = ++latest.current;
    const q = name.trim();
    if (q.length < 2) { setMatches([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(`${API}/api/clients?q=${encodeURIComponent(q)}`, { headers: { Authorization: `Bearer ${localStorage.getItem("mactor_token") || ""}` } });
        if (!r.ok || turn !== latest.current) return;
        const found: ClientMatch[] = await r.json();
        if (turn !== latest.current) return;
        setMatches(found.slice(0, 6));
        setOpen(found.length > 0);
      } catch { /* without connection the field still works as plain text */ }
    }, 250);
  }

  function pick(c: ClientMatch) {
    latest.current++;
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
    setMatches([]);
    onSelect(c);
  }

  return (
    <div style={{ position: "relative" }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
      <input type="text" value={value} onChange={e => type(e.target.value)} onFocus={() => matches.length > 0 && setOpen(true)}
        placeholder="Nombre del cliente" autoComplete="off" style={style} />
      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10, marginTop: 4, background: colors.panel, border: `1px solid ${colors.line}`, borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,.4)", overflow: "hidden" }}>
          {matches.map((c, i) => (
            <button key={c.id} type="button" onMouseDown={e => e.preventDefault()} onClick={() => pick(c)}
              onMouseEnter={e => (e.currentTarget.style.background = colors.hover)} onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 14px", cursor: "pointer", background: "transparent", border: "none", borderBottom: i < matches.length - 1 ? `1px solid ${colors.line}` : "none", fontFamily: "inherit" }}>
              <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: colors.text }}>{c.name}</span>
              {(c.email || c.phone || c.address) && <span style={{ display: "block", marginTop: 2, fontSize: 11, color: colors.muted }}>{[c.email, c.phone, c.address].filter(Boolean).join(" · ")}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
