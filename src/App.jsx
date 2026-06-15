import React, { useState, useEffect } from "react";

// ── Standaardschema ───────────────────────────────────────────────
// Beginner, 2x per week, doel: 10 km in ~14 weken via run/walk-opbouw.

function defaultWeeks() {
  return [
    { run: 1, walk: 2, reps: 8, note: "Rustig wennen aan de wisseling lopen/wandelen." },
    { run: 2, walk: 2, reps: 7, note: "Iets langer lopen, even lang herstel." },
    { run: 3, walk: 2, reps: 6, note: "De loopblokken worden de basis." },
    { run: 4, walk: 2, reps: 5, note: "Eerste echte uithoudingsweek." },
    { run: 5, walk: 2, reps: 4, note: "Langere stukken aaneengesloten." },
    { run: 6, walk: 2, reps: 4, note: "Wandelpauzes worden korter belangrijk." },
    { run: 8, walk: 2, reps: 3, note: "Halverwege — flinke loopblokken." },
    { run: 10, walk: 2, reps: 3, note: "10 minuten lopen aan één stuk." },
    { run: 12, walk: 2, reps: 2, note: "Minder pauzes, meer ritme." },
    { run: 15, walk: 2, reps: 2, note: "Een half uur effectieve loop." },
    { run: 20, walk: 2, reps: 2, note: "Lange duurloop met één pauze." },
    { run: 25, walk: 2, reps: 1, note: "Bijna continu — vertrouwen opbouwen." },
    { run: 40, walk: 0, reps: 1, note: "Continu lopen, tempo onder controle." },
    { run: 55, walk: 0, reps: 1, note: "Taperweek: deze week loop je je 10K." },
  ];
}

function sessionText(w) {
  if (!w.walk || w.walk === 0) {
    return `${w.run} min aaneengesloten hardlopen`;
  }
  return `${w.reps}× ( ${w.run} min lopen + ${w.walk} min wandelen )`;
}

function stats(w) {
  const runTotal = w.run * w.reps;
  const walkTotal = (w.walk || 0) * w.reps;
  const total = runTotal + walkTotal + 10;
  return { runTotal, walkTotal, total };
}

// Hele weken tussen vandaag en de streefdatum (afgerond naar beneden, min 0)
function weeksUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const ms = target - today;
  if (isNaN(ms)) return null;
  return Math.floor(ms / (1000 * 60 * 60 * 24 * 7));
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const WEEKS_KEY = "hardloopschema-weken";
const DONE_KEY = "hardloopschema-voortgang";
const DATE_KEY = "hardloopschema-streefdatum";

export default function App() {
  const [weeks, setWeeks] = useState(() => {
    try {
      const saved = localStorage.getItem(WEEKS_KEY);
      return saved ? JSON.parse(saved) : defaultWeeks();
    } catch {
      return defaultWeeks();
    }
  });

  const [done, setDone] = useState(() => {
    try {
      const saved = localStorage.getItem(DONE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [targetDate, setTargetDate] = useState(() => {
    try {
      return localStorage.getItem(DATE_KEY) || "";
    } catch {
      return "";
    }
  });

  const [open, setOpen] = useState(0);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(WEEKS_KEY, JSON.stringify(weeks)); } catch {}
  }, [weeks]);
  useEffect(() => {
    try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch {}
  }, [done]);
  useEffect(() => {
    try { localStorage.setItem(DATE_KEY, targetDate); } catch {}
  }, [targetDate]);

  const totalSessions = weeks.length * 2;
  const doneCount = Object.values(done).filter(Boolean).length;
  const pct = totalSessions ? Math.round((doneCount / totalSessions) * 100) : 0;

  // Welke week ben je nu "aan het doen"? = aantal volledig afgevinkte weken
  const completedWeeks = weeks.filter(
    (_, wi) => done[`${wi}-1`] && done[`${wi}-2`]
  ).length;
  const currentWeekIdx = Math.min(completedWeeks, weeks.length - 1);

  // ── Streefdatum-analyse ─────────────────────────────────────────
  const wks = weeksUntil(targetDate);
  let dateStatus = null;
  if (targetDate && wks !== null) {
    const weeksLeftInPlan = weeks.length - completedWeeks;
    if (wks < 0) {
      dateStatus = { tone: "warn", title: "Datum is verstreken", body: "Kies een datum in de toekomst om je planning te zien." };
    } else if (wks < weeksLeftInPlan) {
      const tekort = weeksLeftInPlan - wks;
      dateStatus = {
        tone: "warn",
        title: `Krap: ${tekort} week${tekort > 1 ? "en" : ""} te weinig`,
        body: `Je hebt nog ${wks} ${wks === 1 ? "week" : "weken"} tot je 10K, maar nog ${weeksLeftInPlan} weken schema te gaan. Overweeg een extra sessie per week, of haal een of meer weken uit je schema via de bewerkmodus.`,
      };
    } else if (wks === weeksLeftInPlan) {
      dateStatus = {
        tone: "ok",
        title: "Precies op schema",
        body: `Nog ${wks} ${wks === 1 ? "week" : "weken"} te gaan — dat sluit exact aan op je resterende programma. Houd je twee sessies per week aan.`,
      };
    } else {
      const speling = wks - weeksLeftInPlan;
      dateStatus = {
        tone: "ok",
        title: `Ruim op schema · ${speling} week${speling > 1 ? "en" : ""} speling`,
        body: `Nog ${wks} weken tot je 10K en ${weeksLeftInPlan} weken schema te gaan. Genoeg marge om een gemiste sessie op te vangen of een week te herhalen.`,
      };
    }
  }

  const toggle = (wi, s) => {
    if (editing) return;
    setDone((d) => ({ ...d, [`${wi}-${s}`]: !d[`${wi}-${s}`] }));
  };

  const updateField = (index, field, value) =>
    setWeeks((ws) => ws.map((w, i) => (i === index ? { ...w, [field]: value } : w)));
  const numField = (index, field, raw) =>
    updateField(index, field, Math.max(0, parseInt(raw, 10) || 0));

  const removeWeek = (index) => {
    if (!window.confirm(`Week ${index + 1} verwijderen?`)) return;
    setWeeks((ws) => ws.filter((_, i) => i !== index));
    setOpen(-1);
    setDone((d) => {
      const next = {};
      Object.keys(d).forEach((key) => {
        const [w, s] = key.split("-").map(Number);
        if (w === index) return;
        next[`${w > index ? w - 1 : w}-${s}`] = d[key];
      });
      return next;
    });
  };

  const addWeek = () => {
    const last = weeks[weeks.length - 1] || { run: 5, walk: 2, reps: 3 };
    setWeeks((ws) => [...ws, { run: last.run, walk: last.walk, reps: last.reps, note: "Nieuwe week — pas naar wens aan." }]);
    setOpen(weeks.length);
  };

  const moveWeek = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= weeks.length) return;
    setWeeks((ws) => {
      const copy = [...ws];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setOpen(target);
  };

  const resetAll = () => {
    if (!window.confirm("Schema en voortgang terugzetten naar het oorspronkelijke 14-wekenplan?")) return;
    setWeeks(defaultWeeks());
    setDone({});
    setOpen(0);
  };

  const clearProgress = () => {
    if (window.confirm("Alle afgevinkte sessies wissen?")) setDone({});
  };

  return (
    <div style={styles.page}>
      <style>{css}</style>

      <header style={styles.header}>
        <div style={styles.eyebrow}>BEGINNER · 2× PER WEEK · NAAR 10 KM</div>
        <h1 style={styles.title}>
          Van nul naar <span style={styles.tenk}>10 km</span>
        </h1>
        <p style={styles.sub}>
          Een run/walk-opbouw die je zelf kunt vormgeven. Vul je streefdatum
          in en de app rekent uit of je nog op schema ligt.
        </p>

        {/* Streefdatum */}
        <div style={styles.dateCard}>
          <label style={styles.dateLabel} htmlFor="target">
            Mijn 10K-datum
          </label>
          <div style={styles.dateRow}>
            <input
              id="target"
              type="date"
              style={styles.dateInput}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
            {targetDate && (
              <button style={styles.dateClear} onClick={() => setTargetDate("")}>
                Wissen
              </button>
            )}
          </div>
          {targetDate && wks !== null && wks >= 0 && (
            <p style={styles.dateSummary}>
              Nog <strong>{wks} {wks === 1 ? "week" : "weken"}</strong> tot {formatDate(targetDate)}.
            </p>
          )}
          {dateStatus && (
            <div
              style={{
                ...styles.statusBox,
                ...(dateStatus.tone === "ok" ? styles.statusOk : styles.statusWarn),
              }}
            >
              <div style={styles.statusTitle}>{dateStatus.title}</div>
              <div style={styles.statusBody}>{dateStatus.body}</div>
            </div>
          )}
        </div>

        <div style={styles.toolbar}>
          <button
            style={{ ...styles.editBtn, ...(editing ? styles.editBtnActive : {}) }}
            onClick={() => { setEditing((e) => !e); setOpen(-1); }}
          >
            {editing ? "✓ Klaar met bewerken" : "✎ Schema bewerken"}
          </button>
          {editing && (
            <button style={styles.ghostBtn} onClick={resetAll}>
              Standaard terugzetten
            </button>
          )}
        </div>

        {!editing && (
          <div style={styles.progressWrap}>
            <div style={styles.progressTop}>
              <span>Voortgang</span>
              <span style={styles.progressNum}>
                {doneCount}/{totalSessions} sessies · {pct}%
              </span>
            </div>
            <div style={styles.track}>
              <div style={{ ...styles.fill, width: `${pct}%` }} />
            </div>
            {doneCount > 0 && (
              <button style={styles.reset} onClick={clearProgress}>
                Voortgang wissen
              </button>
            )}
          </div>
        )}
      </header>

      <div style={styles.list}>
        {weeks.map((w, wi) => {
          const isOpen = open === wi;
          const isFinal = wi === weeks.length - 1;
          const isCurrent = !editing && wi === currentWeekIdx && doneCount < totalSessions;
          const { runTotal, total } = stats(w);
          const wDone = (done[`${wi}-1`] ? 1 : 0) + (done[`${wi}-2`] ? 1 : 0);

          return (
            <div
              key={wi}
              style={{
                ...styles.card,
                ...(isFinal && !editing ? styles.cardFinal : {}),
                ...(isCurrent ? styles.cardCurrent : {}),
                ...(isOpen ? styles.cardOpen : {}),
              }}
            >
              <div style={styles.cardHead}>
                <button style={styles.headClick} onClick={() => setOpen(isOpen ? -1 : wi)}>
                  <div style={styles.weekBadge}>
                    <span style={styles.weekLabel}>WEEK</span>
                    <span style={styles.weekNum}>{wi + 1}</span>
                  </div>
                  <div style={styles.headMid}>
                    <div style={styles.headTitle}>
                      {isCurrent && <span style={styles.nowTag}>NU</span>}
                      {isFinal && !editing ? "🏁 " : ""}
                      {sessionText(w)}
                    </div>
                    <div style={styles.headMeta}>
                      ± {total} min per sessie · {runTotal} min lopen
                    </div>
                  </div>
                </button>

                <div style={styles.headRight}>
                  {editing ? (
                    <div style={styles.miniBtns}>
                      <button style={styles.miniBtn} onClick={() => moveWeek(wi, -1)} disabled={wi === 0} title="Omhoog">↑</button>
                      <button style={styles.miniBtn} onClick={() => moveWeek(wi, 1)} disabled={wi === weeks.length - 1} title="Omlaag">↓</button>
                      <button style={{ ...styles.miniBtn, ...styles.delBtn }} onClick={() => removeWeek(wi)} title="Verwijderen">✕</button>
                    </div>
                  ) : (
                    <>
                      {wDone > 0 && <span style={styles.dotCount}>{wDone}/2</span>}
                      <button style={styles.chevBtn} onClick={() => setOpen(isOpen ? -1 : wi)}>
                        <span style={{ ...styles.chev, transform: isOpen ? "rotate(90deg)" : "none" }}>›</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {editing && (
                <div style={styles.editBody}>
                  <div style={styles.fieldRow}>
                    <label style={styles.field}>
                      <span style={styles.fieldLabel}>Lopen (min)</span>
                      <input type="number" min="0" style={styles.input} value={w.run} onChange={(e) => numField(wi, "run", e.target.value)} />
                    </label>
                    <label style={styles.field}>
                      <span style={styles.fieldLabel}>Wandelen (min)</span>
                      <input type="number" min="0" style={styles.input} value={w.walk} onChange={(e) => numField(wi, "walk", e.target.value)} />
                    </label>
                    <label style={styles.field}>
                      <span style={styles.fieldLabel}>Herhalingen</span>
                      <input type="number" min="1" style={styles.input} value={w.reps} onChange={(e) => numField(wi, "reps", Math.max(1, parseInt(e.target.value, 10) || 1))} />
                    </label>
                  </div>
                  <label style={styles.field}>
                    <span style={styles.fieldLabel}>Notitie</span>
                    <input type="text" style={styles.input} value={w.note || ""} placeholder="Optionele notitie voor deze week" onChange={(e) => updateField(wi, "note", e.target.value)} />
                  </label>
                  <p style={styles.preview}>{sessionText(w)}</p>
                </div>
              )}

              {!editing && isOpen && (
                <div style={styles.body}>
                  {w.note && <p style={styles.note}>{w.note}</p>}
                  {[1, 2].map((sNum) => {
                    const isDone = done[`${wi}-${sNum}`];
                    return (
                      <button key={sNum} style={{ ...styles.session, ...(isDone ? styles.sessionDone : {}) }} onClick={() => toggle(wi, sNum)}>
                        <span style={{ ...styles.check, ...(isDone ? styles.checkDone : {}) }}>{isDone ? "✓" : ""}</span>
                        <span style={styles.sessionTextWrap}>
                          <strong>Sessie {sNum}</strong>
                          <span style={styles.sessionDetail}>
                            5 min wandelend warmlopen · {sessionText(w)} · 5 min uitlopen
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editing && (
        <button style={styles.addBtn} onClick={addWeek}>+ Week toevoegen</button>
      )}

      <footer style={styles.footer}>
        <p>
          Houd minstens één rustdag tussen je twee sessies. Loop op gevoel:
          je moet tijdens het lopen nog kunnen praten. Pijn of stekende
          klachten? Bouw rustiger op of raadpleeg een arts.
        </p>
      </footer>
    </div>
  );
}

// ── Stijl ─────────────────────────────────────────────────────────
const INK = "#15201c";
const PAPER = "#f3efe6";
const LIME = "#c6f24e";
const MOSS = "#3f6b4f";
const FADE = "#7d8a7f";

const styles = {
  page: { minHeight: "100vh", background: PAPER, color: INK, fontFamily: "'Inter', system-ui, sans-serif", padding: "32px 20px 80px", maxWidth: 720, margin: "0 auto" },
  header: { marginBottom: 24 },
  eyebrow: { fontSize: 12, letterSpacing: "0.16em", fontWeight: 700, color: MOSS, marginBottom: 14 },
  title: { fontFamily: "'Archivo Black', 'Inter', sans-serif", fontSize: 52, lineHeight: 0.95, margin: "0 0 16px", letterSpacing: "-0.02em" },
  tenk: { background: LIME, padding: "0 8px", borderRadius: 4, boxDecorationBreak: "clone" },
  sub: { fontSize: 16, lineHeight: 1.5, color: "#2c3a32", maxWidth: 560 },
  dateCard: { marginTop: 22, background: "#fff", border: `1.5px solid ${INK}`, borderRadius: 14, padding: "16px 18px" },
  dateLabel: { display: "block", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", color: MOSS, marginBottom: 8, textTransform: "uppercase" },
  dateRow: { display: "flex", gap: 10, alignItems: "center" },
  dateInput: { flex: 1, border: `1.5px solid ${INK}`, borderRadius: 9, padding: "10px 12px", fontSize: 15, font: "inherit", background: "#fff", color: INK },
  dateClear: { background: "transparent", border: "none", color: FADE, fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "underline", font: "inherit" },
  dateSummary: { fontSize: 14, color: "#2c3a32", margin: "12px 0 0" },
  statusBox: { marginTop: 12, borderRadius: 11, padding: "12px 14px" },
  statusOk: { background: "#eef6da", border: `1.5px solid ${MOSS}` },
  statusWarn: { background: "#fbeede", border: "1.5px solid #c87f3a" },
  statusTitle: { fontSize: 14, fontWeight: 800, marginBottom: 4 },
  statusBody: { fontSize: 13, lineHeight: 1.45, color: "#2c3a32" },
  toolbar: { display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" },
  editBtn: { background: "#fff", border: `1.5px solid ${INK}`, borderRadius: 99, padding: "10px 18px", fontSize: 14, fontWeight: 700, cursor: "pointer", color: INK, font: "inherit" },
  editBtnActive: { background: INK, color: LIME },
  ghostBtn: { background: "transparent", border: `1.5px solid ${FADE}`, borderRadius: 99, padding: "10px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", color: MOSS, font: "inherit" },
  progressWrap: { marginTop: 18, background: "#fff", border: `1.5px solid ${INK}`, borderRadius: 14, padding: "16px 18px" },
  progressTop: { display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600, marginBottom: 10 },
  progressNum: { color: MOSS },
  track: { height: 10, background: "#e2ddd0", borderRadius: 99, overflow: "hidden" },
  fill: { height: "100%", background: INK, borderRadius: 99, transition: "width .35s ease" },
  reset: { marginTop: 12, background: "transparent", border: "none", color: FADE, fontSize: 12, textDecoration: "underline", cursor: "pointer", padding: 0, font: "inherit", fontWeight: 600 },
  list: { display: "flex", flexDirection: "column", gap: 10 },
  card: { background: "#fff", border: `1.5px solid ${INK}`, borderRadius: 16, overflow: "hidden" },
  cardOpen: { boxShadow: "5px 5px 0 " + INK },
  cardFinal: { background: "#eef6da", borderColor: MOSS },
  cardCurrent: { borderColor: MOSS, borderWidth: 2.5 },
  cardHead: { display: "flex", alignItems: "center", gap: 8, padding: "12px 14px" },
  headClick: { flex: 1, display: "flex", alignItems: "center", gap: 14, background: "transparent", border: "none", cursor: "pointer", textAlign: "left", font: "inherit", color: "inherit", padding: 0, minWidth: 0 },
  weekBadge: { display: "flex", flexDirection: "column", alignItems: "center", background: INK, color: PAPER, borderRadius: 10, padding: "6px 0", width: 48, flexShrink: 0 },
  weekLabel: { fontSize: 8, letterSpacing: "0.1em", fontWeight: 700 },
  weekNum: { fontSize: 22, fontWeight: 800, lineHeight: 1 },
  headMid: { flex: 1, minWidth: 0 },
  headTitle: { fontSize: 15, fontWeight: 700, marginBottom: 2, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" },
  nowTag: { fontSize: 10, fontWeight: 800, letterSpacing: "0.08em", background: MOSS, color: "#fff", borderRadius: 5, padding: "2px 6px" },
  headMeta: { fontSize: 12.5, color: FADE },
  headRight: { display: "flex", alignItems: "center", gap: 8, flexShrink: 0 },
  dotCount: { fontSize: 12, fontWeight: 700, color: MOSS, background: LIME, borderRadius: 99, padding: "2px 8px" },
  chevBtn: { background: "transparent", border: "none", cursor: "pointer", padding: 4 },
  chev: { fontSize: 24, color: INK, transition: "transform .2s ease", lineHeight: 1, display: "inline-block" },
  miniBtns: { display: "flex", gap: 6 },
  miniBtn: { width: 32, height: 32, borderRadius: 8, border: `1.5px solid ${INK}`, background: "#fff", cursor: "pointer", fontSize: 15, fontWeight: 700, color: INK, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 },
  delBtn: { borderColor: "#c0392b", color: "#c0392b" },
  editBody: { padding: "0 14px 16px", borderTop: `1px dashed #d8d2c4`, display: "flex", flexDirection: "column", gap: 12 },
  fieldRow: { display: "flex", gap: 10, marginTop: 14 },
  field: { display: "flex", flexDirection: "column", gap: 4, flex: 1 },
  fieldLabel: { fontSize: 11.5, fontWeight: 700, color: MOSS },
  input: { border: `1.5px solid ${INK}`, borderRadius: 9, padding: "9px 11px", fontSize: 15, font: "inherit", width: "100%", background: "#fff", color: INK },
  preview: { fontSize: 13, color: MOSS, fontWeight: 600, margin: 0, background: PAPER, padding: "8px 12px", borderRadius: 9 },
  body: { padding: "0 14px 14px", borderTop: `1px dashed #d8d2c4` },
  note: { fontSize: 13.5, color: MOSS, fontStyle: "italic", margin: "12px 0 14px" },
  session: { width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", marginBottom: 8, background: PAPER, border: `1.5px solid transparent`, borderRadius: 12, cursor: "pointer", textAlign: "left", font: "inherit", color: "inherit" },
  sessionDone: { background: "#eef6da", borderColor: MOSS, opacity: 0.85 },
  check: { width: 24, height: 24, borderRadius: 7, border: `1.5px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 800, flexShrink: 0, background: "#fff" },
  checkDone: { background: INK, color: LIME, borderColor: INK },
  sessionTextWrap: { display: "flex", flexDirection: "column", gap: 2 },
  sessionDetail: { fontSize: 12.5, color: FADE, marginTop: 2 },
  addBtn: { width: "100%", marginTop: 12, padding: "14px", background: "#fff", border: `2px dashed ${MOSS}`, borderRadius: 14, fontSize: 15, fontWeight: 700, color: MOSS, cursor: "pointer", font: "inherit" },
  footer: { marginTop: 28, fontSize: 13, lineHeight: 1.5, color: FADE, borderTop: `1px solid #ddd6c8`, paddingTop: 16 },
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;600;700;800&display=swap');
* { box-sizing: border-box; }
button:focus-visible, input:focus-visible { outline: 3px solid ${MOSS}; outline-offset: 2px; }
button:disabled { opacity: .35; cursor: not-allowed; }
@media (max-width: 480px) {
  h1 { font-size: 40px !important; }
}
@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
`;