import ProgramDesigner from "./ProgramDesigner";
import { ProgramEditor, ProgramCalendar, ClientAnalytics, HabitAssignment, PerfGoalAssignment, WorkoutSummaryEditor } from "./CoachFeatures";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore, collection, query, where, orderBy, getDocs,
  onSnapshot, doc, addDoc, updateDoc, deleteDoc, serverTimestamp, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ─── Firebase ────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyDwCIb6OQ40TDNlNr1TjxO4kZVf2Ho62X8",
  authDomain: "framewerks-coach.firebaseapp.com",
  projectId: "framewerks-coach",
  storageBucket: "framewerks-coach.firebasestorage.app",
  messagingSenderId: "850336233136",
  appId: "1:850336233136:web:2bf59afb82672435c4ed75"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// ─── Design Tokens ────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0A0A", surface: "#111111", card: "#161616", border: "#252525",
  borderLight: "#2E2E2E", accent: "#E8FF00", accentRed: "#FF3D3D",
  accentBlue: "#00C8FF", accentGreen: "#00FF88", accentOrange: "#FF8C00",
  text: "#FFFFFF", textMuted: "#777777", textDim: "#444444",
};
const F = { display: "'Bebas Neue', 'Impact', sans-serif", body: "system-ui, -apple-system, sans-serif" };

// ─── Shared Styles ────────────────────────────────────────────────────────────
const S = {
  card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 20px", marginBottom: 10 },
  pill: (color = C.accent) => ({
    display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 20,
    fontSize: 10, fontFamily: F.body, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase",
    background: color + "20", color, border: `1px solid ${color}33`,
  }),
  btn: (v = "primary") => ({
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    gap: 8, padding: "10px 20px", borderRadius: 8, border: "none",
    cursor: "pointer", fontFamily: F.display, letterSpacing: "0.08em", fontSize: 15, transition: "all 0.15s",
    ...(v === "primary" ? { background: C.accent, color: "#000" }
      : v === "danger" ? { background: C.accentRed, color: "#fff" }
      : v === "ghost" ? { background: "transparent", color: C.text, border: `1px solid ${C.border}` }
      : v === "dim" ? { background: "transparent", color: C.textMuted, border: `1px solid ${C.border}` }
      : v === "blue" ? { background: C.accentBlue + "22", color: C.accentBlue, border: `1px solid ${C.accentBlue}44` }
      : {}),
  }),
  input: {
    width: "100%", background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 8, padding: "10px 14px", color: C.text,
    fontSize: 14, fontFamily: F.body, outline: "none", boxSizing: "border-box",
  },
  label: {
    fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700,
    letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 6, display: "block",
  },
  sectionTitle: { fontSize: 32, fontFamily: F.display, letterSpacing: "0.05em", lineHeight: 1 },
  sectionSub: { fontSize: 11, fontFamily: F.body, color: C.textMuted, letterSpacing: "0.08em", marginTop: 4 },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtDate = (ts) => {
  if (!ts) return "–";
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });
};
const fmtTime = (ts) => {
  if (!ts) return "";
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
const fmtDateTime = (ts) => {
  if (!ts) return "–";
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};
const getBlockLabel = (blockIndex, exerciseIndex) => `${String.fromCharCode(65 + blockIndex)}${exerciseIndex + 1}`;

// ─── Login ────────────────────────────────────────────────────────────────────
function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const login = async () => {
    setLoading(true); setErr("");
    try { await signInWithPopup(auth, provider); }
    catch { setErr("Sign in failed. Try again."); setLoading(false); }
  };
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", fontFamily: F.display }}>
      <div style={{ width: 420, background: C.surface, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", justifyContent: "center", padding: "60px 48px" }}>
        <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, letterSpacing: "0.3em", marginBottom: 12 }}>FRAMEWERKS</div>
        <div style={{ fontSize: 72, color: C.accent, lineHeight: 0.9, marginBottom: 8 }}>
          COACH<br /><span style={{ color: C.text }}>DASH</span><span style={{ color: C.accentRed }}>.</span>
        </div>
        <div style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted, marginTop: 16, lineHeight: 1.7, maxWidth: 280 }}>
          Real-time client progress. Live workout feeds. Complete training history. All in one place.
        </div>
        <div style={{ marginTop: 40 }}>
          {err && <div style={{ background: C.accentRed + "22", border: `1px solid ${C.accentRed}44`, borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 12, fontFamily: F.body, color: C.accentRed }}>{err}</div>}
          <button onClick={login} disabled={loading} style={{ ...S.btn("primary"), width: "100%", fontSize: 20, padding: "16px 24px", opacity: loading ? 0.6 : 1 }}>
            {loading ? "SIGNING IN..." : "SIGN IN WITH GOOGLE"}
          </button>
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gridTemplateRows: "repeat(6, 1fr)", gap: 1 }}>
          {Array(48).fill(0).map((_, i) => (
            <div key={i} style={{ background: i % 7 === 0 ? C.accent + "08" : i % 5 === 0 ? C.accentRed + "05" : C.surface, borderRadius: 4 }} />
          ))}
        </div>
        <div style={{ fontSize: 140, lineHeight: 1, color: C.accent + "10", fontFamily: F.display, zIndex: 1 }}>FW</div>
      </div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, color = C.text, sub }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 20px" }}>
      <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 42, fontFamily: F.display, color, lineHeight: 1, marginTop: 6 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({ clients, workoutLogs, filterClientId, onFilterClient, onViewLog }) {
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const [calSearch, setCalSearch] = useState("");
  const [programs, setPrograms] = useState([]);
  const [hoveredDay, setHoveredDay] = useState(null);

  useEffect(() => {
    getDocs(collection(db, "programs")).then(snap => {
      setPrograms(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }).catch(e => console.error(e));
  }, []);

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  const todayLogs = workoutLogs.filter(l => {
    const d = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
    return d.toISOString().slice(0, 10) === todayStr;
  });

  const getWeekStart = (d) => {
    const dt = new Date(d); const day = dt.getDay();
    const diff = day === 0 ? 6 : day - 1;
    dt.setDate(dt.getDate() - diff); dt.setHours(0,0,0,0); return dt;
  };
  const weekStart = getWeekStart(today);
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);

  const weekLogs = workoutLogs.filter(l => {
    const d = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
    return d >= weekStart && d < weekEnd;
  });

  const getClientName = (userId) => {
    const c = clients.find(c => c.userId === userId || c.id === userId);
    return c?.name || c?.email?.split("@")[0] || userId?.slice(0, 10) + "...";
  };
  const getClientColor = (userId) => {
    const colors = [C.accentBlue, C.accentGreen, C.accent, C.accentOrange || "#FF8C00", C.accentRed || "#FF3D3D"];
    const idx = clients.findIndex(c => c.userId === userId || c.id === userId);
    return colors[idx % colors.length];
  };
  const getClientInitial = (userId) => {
    const c = clients.find(c => c.userId === userId || c.id === userId);
    return (c?.name || c?.email || "?")[0].toUpperCase();
  };

  // Calendar helpers
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const firstDayOfWeek = new Date(calMonth.year, calMonth.month, 1).getDay();
  const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  const logsByDate = {};
  workoutLogs.forEach(l => {
    const d = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
    const key = d.toISOString().slice(0, 10);
    if (!logsByDate[key]) logsByDate[key] = [];
    logsByDate[key].push(l);
  });

  const prevMonth = () => setCalMonth(prev => prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 });
  const nextMonth = () => setCalMonth(prev => prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 });
  const goToday = () => setCalMonth({ year: today.getFullYear(), month: today.getMonth() });
  const monthLabel = new Date(calMonth.year, calMonth.month).toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();

  const filteredClientIds = calSearch
    ? new Set(clients.filter(c => (c.name || c.email || "").toLowerCase().includes(calSearch.toLowerCase())).map(c => c.userId || c.id))
    : null;

  // Program helpers
  const getClientProgram = (client) => programs.find(p => p.assignedClientId === client.id);

  const getWeeksInfo = (client) => {
    const prog = getClientProgram(client);
    if (!prog || !prog.weeks) return null;
    const totalWeeks = parseInt(prog.weeks) || 0;
    if (!totalWeeks) return null;
    const clientId = client.userId || client.id;
    const clientLogs = workoutLogs.filter(l => l.userId === clientId).sort((a, b) => {
      const da = a.completedAt?.toDate ? a.completedAt.toDate() : new Date(a.completedAt || 0);
      const db2 = b.completedAt?.toDate ? b.completedAt.toDate() : new Date(b.completedAt || 0);
      return da - db2;
    });
    if (clientLogs.length === 0) return { totalWeeks, currentWeek: 1, weeksLeft: totalWeeks, isLastWeek: false, progName: prog.name };
    const firstDate = clientLogs[0].completedAt?.toDate ? clientLogs[0].completedAt.toDate() : new Date(clientLogs[0].completedAt || 0);
    const weeksSinceStart = Math.floor((Date.now() - firstDate.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;
    const currentWeek = Math.min(weeksSinceStart, totalWeeks);
    const weeksLeft = Math.max(0, totalWeeks - currentWeek);
    return { totalWeeks, currentWeek, weeksLeft, isLastWeek: weeksLeft === 0, progName: prog.name };
  };

  const getWeeklyCompletion = (client) => {
    const clientId = client.userId || client.id;
    const prog = getClientProgram(client);
    const daysPerWeek = prog?.days?.length || 0;
    const completed = weekLogs.filter(l => l.userId === clientId).length;
    return { completed, total: daysPerWeek || completed || 0 };
  };

  return (
    <div>
      {/* Header + Stats */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <div style={S.sectionTitle}>OVERVIEW</div>
          <div style={S.sectionSub}>{today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <label style={{ ...S.label, marginBottom: 0 }}>FILTER:</label>
          <select value={filterClientId || ""} onChange={e => onFilterClient(e.target.value || null)}
            style={{ ...S.input, width: "auto", minWidth: 180, fontSize: 13 }}>
            <option value="">All Clients</option>
            {clients.map(c => <option key={c.id} value={c.userId || c.id}>{c.name || c.email}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 28 }}>
        <StatCard label="Total Clients" value={clients.length} color={C.accent} />
        <StatCard label="Today" value={todayLogs.length} color={C.accentBlue} sub="workouts completed" />
        <StatCard label="This Week" value={weekLogs.length} color={C.accentGreen} sub="total workouts" />
      </div>

      {/* ════════ FULL CALENDAR ════════ */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20, marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={prevMonth} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 10px", cursor: "pointer", color: C.textMuted, fontFamily: F.display, fontSize: 16 }}>‹</button>
            <div style={{ fontSize: 20, fontFamily: F.display, letterSpacing: "0.08em", minWidth: 200, textAlign: "center" }}>{monthLabel}</div>
            <button onClick={nextMonth} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 10px", cursor: "pointer", color: C.textMuted, fontFamily: F.display, fontSize: 16 }}>›</button>
            <button onClick={goToday} style={{ background: "transparent", border: `1px solid ${C.accent}44`, borderRadius: 6, padding: "5px 12px", cursor: "pointer", color: C.accent, fontFamily: F.display, fontSize: 11, letterSpacing: "0.1em" }}>TODAY</button>
          </div>
          <input type="text" placeholder="Search client..." value={calSearch} onChange={e => setCalSearch(e.target.value)}
            style={{ ...S.input, width: 200, padding: "7px 12px", fontSize: 12 }} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 4 }}>
          {["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d => (
            <div key={d} style={{ textAlign: "center", fontSize: 10, fontFamily: F.display, color: C.textDim, letterSpacing: "0.15em", padding: "6px 0" }}>{d}</div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} style={{ minHeight: 80, background: C.surface, borderRadius: 6, opacity: 0.3 }} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${calMonth.year}-${String(calMonth.month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
            const isToday = dateStr === todayStr;
            const dayLogs = (logsByDate[dateStr] || []).filter(l => !filteredClientIds || filteredClientIds.has(l.userId));
            const isHovered = hoveredDay === dateStr;
            return (
              <div key={dayNum}
                onMouseEnter={() => setHoveredDay(dateStr)}
                onMouseLeave={() => setHoveredDay(null)}
                style={{
                  minHeight: 80, background: isToday ? C.accent + "0D" : C.surface, borderRadius: 6, padding: "4px 6px",
                  border: isToday ? `2px solid ${C.accent}` : `1px solid ${isHovered ? C.textDim : "transparent"}`,
                  position: "relative", cursor: "default", transition: "border 0.15s"
                }}>
                <div style={{ fontSize: 12, fontFamily: F.display, color: isToday ? C.accent : C.textMuted, marginBottom: 4 }}>{dayNum}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {dayLogs.slice(0, 3).map((log, li) => (
                    <div key={li} onClick={() => onViewLog(log)}
                      style={{
                        display: "flex", alignItems: "center", gap: 4, cursor: "pointer",
                        background: getClientColor(log.userId) + "1A", borderRadius: 4, padding: "2px 5px",
                        borderLeft: `3px solid ${getClientColor(log.userId)}`
                      }}>
                      <span style={{ fontSize: 9, fontFamily: F.body, color: getClientColor(log.userId), fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {getClientInitial(log.userId)} {log.workoutName?.split(" ").slice(0, 2).join(" ") || "Workout"}
                      </span>
                    </div>
                  ))}
                  {dayLogs.length > 3 && (
                    <div style={{ fontSize: 9, fontFamily: F.body, color: C.textDim, textAlign: "center" }}>+{dayLogs.length - 3} more</div>
                  )}
                </div>
                {isHovered && dayLogs.length > 0 && (
                  <div style={{
                    position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)", zIndex: 20,
                    background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: 10, minWidth: 180,
                    boxShadow: "0 4px 20px rgba(0,0,0,0.5)", marginBottom: 4
                  }}>
                    <div style={{ fontSize: 11, fontFamily: F.display, color: C.accent, marginBottom: 6 }}>
                      {new Date(dateStr + "T12:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </div>
                    {dayLogs.map((log, li) => (
                      <div key={li} style={{ fontSize: 11, fontFamily: F.body, color: C.text, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${getClientColor(log.userId)}` }}>
                        <div style={{ fontWeight: 700 }}>{getClientName(log.userId)}</div>
                        <div style={{ color: C.textMuted }}>{log.workoutName}{log.duration ? ` · ${Math.floor(log.duration / 60)}min` : ""}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {clients.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
            {clients.map(c => (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: getClientColor(c.userId || c.id) }} />
                <span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted }}>{c.name || c.email?.split("@")[0]}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ════════ CLIENT PROGRAMS + WEEKLY COMPLETION ════════ */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 28 }}>

        {/* Program Status */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20 }}>
          <div style={{ fontSize: 16, fontFamily: F.display, letterSpacing: "0.08em", color: C.accentBlue, marginBottom: 14 }}>CLIENT PROGRAMS</div>
          {clients.length === 0 ? (
            <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, textAlign: "center", padding: 20 }}>No clients yet</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {clients.map(client => {
                const info = getWeeksInfo(client);
                const prog = getClientProgram(client);
                return (
                  <div key={client.id} style={{
                    background: C.surface, borderRadius: 10, padding: "12px 14px",
                    border: `1px solid ${info?.isLastWeek ? C.accent : C.border}`,
                    position: "relative"
                  }}>
                    {info?.isLastWeek && (
                      <div style={{
                        position: "absolute", top: -6, right: -6,
                        background: C.accent, color: "#000", fontSize: 10, fontFamily: F.display,
                        borderRadius: 10, padding: "3px 8px", letterSpacing: "0.05em",
                        boxShadow: "0 2px 8px rgba(232,255,0,0.3)"
                      }}>⭐ PLAN NEXT</div>
                    )}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: 14, fontFamily: F.display }}>{client.name || client.email?.split("@")[0]}</div>
                        {prog ? (
                          <div style={{ fontSize: 11, fontFamily: F.body, color: C.accentBlue, marginTop: 2 }}>{prog.name}</div>
                        ) : (
                          <div style={{ fontSize: 11, fontFamily: F.body, color: C.textDim, marginTop: 2 }}>No program assigned</div>
                        )}
                      </div>
                      {info && (
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 20, fontFamily: F.display, color: info.isLastWeek ? C.accent : C.text }}>{info.weeksLeft}</div>
                          <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, letterSpacing: "0.1em" }}>WEEKS LEFT</div>
                        </div>
                      )}
                    </div>
                    {info && info.totalWeeks > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, fontFamily: F.body, color: C.textDim, marginBottom: 3 }}>
                          <span>Week {info.currentWeek}</span>
                          <span>{info.totalWeeks} weeks total</span>
                        </div>
                        <div style={{ height: 4, background: C.border, borderRadius: 2, overflow: "hidden" }}>
                          <div style={{
                            height: "100%", borderRadius: 2, transition: "width 0.3s",
                            width: `${(info.currentWeek / info.totalWeeks) * 100}%`,
                            background: info.isLastWeek ? C.accent : C.accentGreen
                          }} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Weekly Completion */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 20 }}>
          <div style={{ fontSize: 16, fontFamily: F.display, letterSpacing: "0.08em", color: C.accentGreen, marginBottom: 4 }}>THIS WEEK</div>
          <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, marginBottom: 14, letterSpacing: "0.1em" }}>
            {weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} — {new Date(weekEnd.getTime() - 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </div>
          {clients.length === 0 ? (
            <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, textAlign: "center", padding: 20 }}>No clients yet</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {clients.map(client => {
                const comp = getWeeklyCompletion(client);
                const clientId = client.userId || client.id;
                const clientWeekLogs = weekLogs.filter(l => l.userId === clientId);
                const allDone = comp.total > 0 && comp.completed >= comp.total;
                return (
                  <div key={client.id} style={{ background: C.surface, borderRadius: 10, padding: "12px 14px", border: `1px solid ${allDone ? C.accentGreen + "44" : C.border}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div style={{ fontSize: 14, fontFamily: F.display }}>{client.name || client.email?.split("@")[0]}</div>
                      <div style={{ fontSize: 13, fontFamily: F.display, color: allDone ? C.accentGreen : C.text }}>
                        {comp.completed}{comp.total > 0 ? `/${comp.total}` : ""} {allDone ? "✓" : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
                      {["M","T","W","T","F","S","S"].map((dayLabel, di) => {
                        const dayDate = new Date(weekStart);
                        dayDate.setDate(dayDate.getDate() + di);
                        const dayStr = dayDate.toISOString().slice(0, 10);
                        const hasLog = clientWeekLogs.some(l => {
                          const d2 = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
                          return d2.toISOString().slice(0, 10) === dayStr;
                        });
                        const isToday2 = dayStr === todayStr;
                        return (
                          <div key={di} style={{ flex: 1, textAlign: "center" }}>
                            <div style={{ fontSize: 8, fontFamily: F.display, color: C.textDim, marginBottom: 3 }}>{dayLabel}</div>
                            <div style={{
                              width: "100%", height: 24, borderRadius: 4,
                              background: hasLog ? C.accentGreen : (isToday2 ? C.accent + "1A" : C.border + "44"),
                              border: isToday2 ? `1px solid ${C.accent}44` : "none",
                              display: "flex", alignItems: "center", justifyContent: "center"
                            }}>
                              {hasLog && <span style={{ fontSize: 10, fontFamily: F.display, color: "#000" }}>✓</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {clientWeekLogs.length > 0 && (
                      <div style={{ fontSize: 10, fontFamily: F.body, color: C.textDim }}>
                        {clientWeekLogs.map(l => l.workoutName).filter(Boolean).join(" · ")}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ════════ RECENT WORKOUTS ════════ */}
      <div>
        <div style={{ fontSize: 18, fontFamily: F.display, letterSpacing: "0.05em", marginBottom: 12 }}>RECENT WORKOUTS</div>
        {(filterClientId ? workoutLogs.filter(l => l.userId === filterClientId) : workoutLogs).slice(0, 10).map((log, i) => (
          <div key={log.id || i} onClick={() => onViewLog(log)}
            style={{ ...S.card, cursor: "pointer", marginBottom: 8 }}
            onMouseEnter={e => e.currentTarget.style.borderColor = C.borderLight}
            onMouseLeave={e => e.currentTarget.style.borderColor = C.border}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 15, fontFamily: F.display }}>{log.workoutName}</div>
                <div style={{ fontSize: 11, fontFamily: F.body, color: C.accentBlue, marginTop: 1 }}>{getClientName(log.userId)}</div>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, marginTop: 1 }}>
                  {fmtDateTime(log.completedAt)}{log.duration ? ` · ${Math.floor(log.duration / 60)}min` : ""}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {log.rating && <div style={{ fontFamily: F.display, fontSize: 18, color: C.accent }}>{log.rating}★</div>}
                <div style={{ color: C.textDim, fontSize: 20 }}>›</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Clients Tab ──────────────────────────────────────────────────────────────
function ClientsTab({ clients, workoutLogs, clientUserData={}, clientWeightLogs={}, onAddClient, onSelectClient }) {
  const [showAdd, setShowAdd] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", email: "", program: "Rebuild Method" });
  const [saving, setSaving] = useState(false);
  const [linkEmail, setLinkEmail] = useState({});
  const [linking, setLinking] = useState({});
  const [linkMsg, setLinkMsg] = useState({});

  const handleAdd = async () => {
    if (!newClient.name || !newClient.email) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "clients"), { ...newClient, createdAt: serverTimestamp(), active: true });
      setNewClient({ name: "", email: "", program: "Rebuild Method" });
      setShowAdd(false);
      onAddClient();
    } catch (e) { console.error(e); }
    setSaving(false);
  };

  const handleLink = async (clientId) => {
    const email = linkEmail[clientId];
    if (!email) return;
    setLinking({ ...linking, [clientId]: true });
    try {
      const q = query(collection(db, "workoutLogs"), where("userEmail", "==", email));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const userId = snap.docs[0].data().userId;
        await updateDoc(doc(db, "clients", clientId), { userId, linkedEmail: email });
        setLinkMsg({ ...linkMsg, [clientId]: "✓ Linked successfully!" });
        onAddClient();
      } else {
        await updateDoc(doc(db, "clients", clientId), { linkedEmail: email, pendingLink: true });
        setLinkMsg({ ...linkMsg, [clientId]: "Email saved — will link when client logs their first workout." });
        onAddClient();
      }
    } catch (e) { console.error(e); }
    setLinking({ ...linking, [clientId]: false });
  };

  const getClientLogs = (client) => workoutLogs.filter(l => l.userId === client.userId || l.userId === client.id);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <div style={S.sectionTitle}>CLIENTS</div>
          <div style={S.sectionSub}>{clients.length} ATHLETES ENROLLED</div>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} style={{ ...S.btn("primary"), fontSize: 14 }}>+ ADD CLIENT</button>
      </div>

      {showAdd && (
        <div style={{ ...S.card, border: `1px solid ${C.accent}44`, marginBottom: 20 }}>
          <div style={{ fontSize: 18, fontFamily: F.display, marginBottom: 16 }}>NEW CLIENT</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div>
              <label style={S.label}>NAME</label>
              <input value={newClient.name} onChange={e => setNewClient({ ...newClient, name: e.target.value })} placeholder="John Doe" style={S.input} />
            </div>
            <div>
              <label style={S.label}>EMAIL</label>
              <input value={newClient.email} onChange={e => setNewClient({ ...newClient, email: e.target.value })} placeholder="john@email.com" style={S.input} />
            </div>
            <div>
              <label style={S.label}>PROGRAM</label>
              <select value={newClient.program} onChange={e => setNewClient({ ...newClient, program: e.target.value })} style={{ ...S.input, fontFamily: F.body }}>
                <option>Rebuild Method</option>
                <option>Strength Foundation</option>
                <option>Custom Program</option>
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => setShowAdd(false)} style={{ ...S.btn("ghost"), flex: 1 }}>CANCEL</button>
            <button onClick={handleAdd} disabled={saving} style={{ ...S.btn("primary"), flex: 2, opacity: saving ? 0.6 : 1 }}>
              {saving ? "SAVING..." : "ADD CLIENT"}
            </button>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
        {clients.map(client => {
          const logs = getClientLogs(client);
          const lastLog = logs[0];
          const isLinked = !!client.userId;
          return (
            <div key={client.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: isLinked ? C.accent : C.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontFamily: F.display, color: isLinked ? "#000" : C.textMuted, flexShrink: 0 }}>
                  {(client.name || client.email || "?")[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 18, fontFamily: F.display, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {client.name || client.email?.split("@")[0]}
                  </div>
                  <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{client.email}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span style={S.pill(isLinked ? C.accentGreen : C.textDim)}>{isLinked ? "✓ LINKED" : "NOT LINKED"}</span>
                <span style={S.pill(C.accentBlue)}>{logs.length} sessions</span>
                {client.program && <span style={S.pill(C.textDim)}>{client.program}</span>}
              </div>
              {lastLog && <div style={{ fontSize: 10, fontFamily: F.body, color: C.textDim }}>Last workout: {fmtDate(lastLog.completedAt)}</div>}

              {/* Live client data from app */}
              {(() => {
                const uid = client.userId;
                const userData = uid ? clientUserData[uid] : null;
                const wl = uid ? clientWeightLogs[uid] : null;
                const latestWeight = wl?.[0]?.weight;
                const goalWeight = userData?.profile?.goalWeight;
                const todayKey = new Date().toISOString().slice(0, 10);
                const wb = userData?.wellbeing?.[todayKey] || {};
                const selectedGoals = (userData?.goals || []).filter(g => g.selected).slice(0, 2);
                if (!userData && !latestWeight) return null;
                return (
                  <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                    {latestWeight && (
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.1em" }}>WEIGHT</span>
                        <span style={{ fontSize: 13, fontFamily: F.display, color: C.accent }}>
                          {latestWeight} lbs{goalWeight ? ` / ${goalWeight} goal` : ""}
                        </span>
                      </div>
                    )}
                    {Object.keys(wb).length > 0 && (
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {[["energy","⚡"],["sleep","😴"],["soreness","💪"],["stress","🧠"]].map(([k,i]) =>
                          wb[k] ? <span key={k} style={{ fontSize: 10, fontFamily: F.body, background: C.surface, borderRadius: 6, padding: "2px 7px", color: C.textMuted }}>{i} {wb[k]}/5</span> : null
                        )}
                      </div>
                    )}
                    {selectedGoals.length > 0 && (
                      <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted }}>
                        🎯 {selectedGoals.map(g => g.name).join(" · ")}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Link section */}
              {!isLinked && (
                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
                  <label style={S.label}>LINK CLIENT APP ACCOUNT</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      placeholder="Client's Google email"
                      value={linkEmail[client.id] || ""}
                      onChange={e => setLinkEmail({ ...linkEmail, [client.id]: e.target.value })}
                      style={{ ...S.input, flex: 1, padding: "8px 10px", fontSize: 12 }}
                    />
                    <button onClick={() => handleLink(client.id)} disabled={linking[client.id]}
                      style={{ ...S.btn("blue"), padding: "8px 12px", fontSize: 12, flexShrink: 0 }}>
                      LINK
                    </button>
                  </div>
                  {linkMsg[client.id] && (
                    <div style={{ fontSize: 11, fontFamily: F.body, color: C.accentGreen, marginTop: 6 }}>{linkMsg[client.id]}</div>
                  )}
                </div>
              )}

              <button onClick={() => onSelectClient(client)} style={{ ...S.btn("ghost"), width: "100%", fontSize: 12, padding: "8px", marginTop: "auto" }}>
                VIEW PROGRESS
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Programs Tab ─────────────────────────────────────────────────────────────
function ProgramsTab({ clients, workoutLogs=[] }) {
  const [view,            setView]           = useState("list");
  const [programs,        setPrograms]        = useState([]);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [showSummaryEditor, setShowSummaryEditor] = useState(false);

  const loadPrograms = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "programs"));
      setPrograms(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadPrograms(); }, []);

  // Duplicate program
  const duplicateProgram = async (prog) => {
    try {
      const { id, ...data } = prog;
      await addDoc(collection(db, "programs"), {
        ...data,
        name: `${prog.name} (Copy)`,
        assignedClientId: null,
        createdAt: serverTimestamp(),
      });
      loadPrograms();
    } catch(e) { console.error(e); }
  };

  // Delete program
  const deleteProgram = async (progId) => {
    if(!window.confirm("Delete this program?")) return;
    try {
      await deleteDoc(doc(db, "programs", progId));
      loadPrograms();
    } catch(e) { console.error(e); }
  };

  if (view === "designer") return <ProgramDesigner clients={clients} onBack={() => { setView("list"); loadPrograms(); }} />;

  if (view === "editor" && selectedProgram) return (
    <ProgramEditor
      program={selectedProgram}
      clients={clients}
      onBack={() => { setView("list"); loadPrograms(); }}
      onSaved={(updated) => { setSelectedProgram(updated); loadPrograms(); }}
    />
  );

  if (view === "summaries" && selectedProgram) return (
    <div>
      <button onClick={() => setView("list")} style={{ ...S.btn("dim"), fontSize: 12, padding: "6px 12px", marginBottom: 20 }}>← BACK</button>
      <WorkoutSummaryEditor program={selectedProgram} clients={clients} onClose={() => setView("list")} />
    </div>
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <div style={S.sectionTitle}>PROGRAMS</div>
          <div style={S.sectionSub}>{programs.length} PROGRAMS CREATED</div>
        </div>
        <button onClick={() => setView("designer")} style={{ ...S.btn("primary"), fontSize: 14 }}>+ NEW PROGRAM</button>
      </div>
      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: C.textMuted, fontFamily: F.display }}>LOADING...</div>
      ) : programs.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0" }}>
          <div style={{ fontSize: 48, fontFamily: F.display, color: C.textDim, marginBottom: 12 }}>0</div>
          <div style={{ fontFamily: F.body, color: C.textMuted, fontSize: 13 }}>No programs yet. Click New Program to build one.</div>
        </div>
      ) : (() => {
        // Determine active clients — have a workout log in the last 30 days
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const activeClientIds = new Set();
        workoutLogs.forEach(l => {
          const d = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
          if (d.getTime() > thirtyDaysAgo) activeClientIds.add(l.userId);
        });
        // Also check by client.id mapping
        const isActiveClient = (c) => activeClientIds.has(c.userId) || activeClientIds.has(c.id);

        const currentPrograms = programs.filter(p => p.assignedClientId && clients.some(c => c.id === p.assignedClientId && isActiveClient(c)));
        const pastPrograms = programs.filter(p => p.assignedClientId && clients.some(c => c.id === p.assignedClientId && !isActiveClient(c)));
        const templatePrograms = programs.filter(p => !p.assignedClientId || !clients.some(c => c.id === p.assignedClientId));

        const renderProgramCard = (program) => {
          const assignedClient = clients.find(c => c.id === program.assignedClientId);
          const totalExercises = (program.days||[]).reduce((s,d)=>s+(d.blocks||[]).reduce((s2,b)=>s2+(b.exercises?.length||0),0),0)
            || (program.blocks||[]).reduce((s,b)=>s+(b.exercises?.length||0),0);
          return (
            <div key={program.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "20px", display: "flex", flexDirection: "column", gap: 10 }}
              onMouseEnter={e => e.currentTarget.style.borderColor = C.accent + "44"}
              onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
              <div style={{ fontSize: 22, fontFamily: F.display }}>{program.name}</div>
              <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>
                {program.weeks} weeks · {(program.days||program.blocks||[]).length} {program.days?"days":"blocks"} · {totalExercises} exercises{(program.days||[]).some(d=>d.type==="cardio") ? " · includes cardio" : ""}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {assignedClient && <span style={S.pill(C.accentGreen)}>{assignedClient.name || assignedClient.email}</span>}
                {!assignedClient && <span style={{ fontSize: 10, fontFamily: F.body, background: C.surface, borderRadius: 12, padding: "2px 10px", color: C.textDim, border: `1px solid ${C.border}` }}>TEMPLATE</span>}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: "auto", paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
                <button onClick={() => { setSelectedProgram(program); setView("editor"); }}
                  style={{ ...S.btn("primary"), fontSize: 12, padding: "6px 12px", flex: 1 }}>EDIT</button>
                <button onClick={() => { setSelectedProgram(program); setView("summaries"); }}
                  style={{ ...S.btn("blue"), fontSize: 12, padding: "6px 12px", flex: 1 }}>SUMMARIES</button>
                <button onClick={() => duplicateProgram(program)}
                  style={{ ...S.btn("ghost"), fontSize: 12, padding: "6px 12px", flex: 1 }}>DUPLICATE</button>
                <button onClick={() => deleteProgram(program.id)}
                  style={{ ...S.btn("danger"), fontSize: 12, padding: "6px 10px" }}>✕</button>
              </div>
            </div>
          );
        };

        return (
          <div>
            {/* Current Programs — active clients */}
            <div style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 16, fontFamily: F.display, letterSpacing: "0.08em", color: C.accentGreen }}>CURRENT PROGRAMS</div>
                <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>{currentPrograms.length} active</div>
              </div>
              {currentPrograms.length === 0 ? (
                <div style={{ textAlign: "center", padding: "24px 0", color: C.textMuted, fontFamily: F.body, fontSize: 12, background: C.card, borderRadius: 12, border: `1px solid ${C.border}` }}>
                  No programs for currently active clients
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
                  {currentPrograms.map(renderProgramCard)}
                </div>
              )}
            </div>

            {/* Past Client Programs — assigned but client inactive */}
            {pastPrograms.length > 0 && (
            <div style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 16, fontFamily: F.display, letterSpacing: "0.08em", color: C.accentOrange || "#FF8C00" }}>CLIENT PROGRAMS</div>
                <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>{pastPrograms.length} inactive</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
                {pastPrograms.map(renderProgramCard)}
              </div>
            </div>
            )}

            {/* Template / Unassigned Programs */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 16, fontFamily: F.display, letterSpacing: "0.08em", color: C.accentBlue }}>TEMPLATES</div>
                <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>{templatePrograms.length} unassigned</div>
              </div>
              {templatePrograms.length === 0 ? (
                <div style={{ textAlign: "center", padding: "24px 0", color: C.textMuted, fontFamily: F.body, fontSize: 12, background: C.card, borderRadius: 12, border: `1px solid ${C.border}` }}>
                  No template programs — duplicate an assigned program to create one
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
                  {templatePrograms.map(renderProgramCard)}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ─── Progress Tab ─────────────────────────────────────────────────────────────
function ProgressTab({ clients, workoutLogs, clientUserData={}, clientWeightLogs={}, selectedClientId, onSelectClient, viewLog, onViewLog }) {
  const [selectedExercise, setSelectedExercise] = useState("");
  const [filterClient,     setFilterClient]     = useState(selectedClientId || "");
  const [detailedLog,      setDetailedLog]      = useState(viewLog || null);
  const [progressSubTab,   setProgressSubTab]   = useState("analytics");

  useEffect(() => { if (viewLog) setDetailedLog(viewLog); }, [viewLog]);
  useEffect(() => { if (selectedClientId) setFilterClient(selectedClientId); }, [selectedClientId]);

  const resolveUserId = (val) => {
    if (!val) return null;
    const c = clients.find(c => c.id === val || c.userId === val);
    return c?.userId || val;
  };

  const clientLogs = filterClient
    ? workoutLogs.filter(l => l.userId === resolveUserId(filterClient))
    : workoutLogs;

  const selectedClient = clients.find(c => c.id === filterClient || c.userId === filterClient);
  const allExercises   = [...new Set(clientLogs.flatMap(l => l.exercises?.map(e => e.name) || []))];

  const exerciseHistory = clientLogs
    .filter(l => l.exercises?.some(e => e.name === selectedExercise))
    .map(l => {
      const ex = l.exercises.find(e => e.name === selectedExercise);
      const done = ex?.sets?.filter(s => s.completed) || [];
      const top  = done.reduce((b, s) => parseFloat(s.weight || 0) > parseFloat(b?.weight || 0) ? s : b, null);
      return {
        logId: l.id,
        date: l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0),
        workoutName: l.workoutName,
        topWeight: parseFloat(top?.weight) || 0,
        topReps: top?.reps || 0,
        completedSets: done.length,
      };
    })
    .sort((a, b) => a.date - b.date);

  const maxWeight = exerciseHistory.length > 0 ? Math.max(...exerciseHistory.map(d => d.topWeight)) : 0;

  // ── Detailed log view ──
  if (detailedLog) {
    const log    = workoutLogs.find(l => l.id === detailedLog);
    if (!log) { setDetailedLog(null); return null; }
    const client = clients.find(c => c.userId === log.userId || c.id === log.userId);
    return (
      <div>
        <button onClick={() => { setDetailedLog(null); onViewLog(null); }}
          style={{ ...S.btn("ghost"), marginBottom: 20, fontSize: 13 }}>← BACK</button>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 32, fontFamily: F.display }}>{log.workoutName}</div>
            <div style={{ fontSize: 12, fontFamily: F.body, color: C.accentBlue, marginTop: 2 }}>
              {client?.name || client?.email || log.userId?.slice(0, 20)}
            </div>
            <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, marginTop: 2 }}>
              {fmtDateTime(log.completedAt)}{log.duration ? ` · ${Math.floor(log.duration / 60)} min` : ""}
            </div>
          </div>
          {log.rating && (
            <div style={{ fontSize: 48, fontFamily: F.display, color: C.accent }}>
              {log.rating}<span style={{ fontSize: 20, color: C.textMuted }}>★</span>
            </div>
          )}
        </div>
        {log.notes && (
          <div style={{ ...S.card, fontFamily: F.body, fontSize: 13, color: C.textMuted, fontStyle: "italic", marginBottom: 16 }}>
            "{log.notes}"
          </div>
        )}
        {log.exercises?.map((ex, i) => (
          <div key={i} style={S.card}>
            <div style={{ fontSize: 20, fontFamily: F.display, marginBottom: 12 }}>{ex.name}</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: F.body, fontSize: 13 }}>
              <thead>
                <tr>
                  {["SET","WEIGHT","REPS","STATUS"].map(h => (
                    <th key={h} style={{ textAlign: "left", color: C.textMuted, fontWeight: 700,
                      letterSpacing: "0.1em", paddingBottom: 8, fontSize: 10 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ex.sets?.map((s, si) => (
                  <tr key={si} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: "8px 0", fontFamily: F.display, fontSize: 18 }}>{s.setNumber}</td>
                    <td style={{ padding: "8px 0", color: s.completed ? C.text : C.textMuted }}>
                      {s.weight ? `${s.weight} lbs` : "–"}
                    </td>
                    <td style={{ padding: "8px 0", color: s.completed ? C.text : C.textMuted }}>{s.reps || "–"}</td>
                    <td style={{ padding: "8px 0" }}>
                      <span style={{ color: s.completed ? C.accentGreen : C.textDim }}>
                        {s.completed ? "✓ Done" : "–"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    );
  }

  // ── Helper: get last 7 days as date strings ──
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d);
    }
    return days;
  };
  const last7 = getLast7Days();
  const dayLabels = last7.map(d => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }));

  // Group logs by client for last 7 days
  const clientWeekData = clients.map(client => {
    const uid = client.userId || client.id;
    const logs = workoutLogs.filter(l => l.userId === uid);
    const weekLogs = last7.map(day => {
      const dayStr = day.toISOString().slice(0, 10);
      return logs.filter(l => {
        const ld = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
        return ld.toISOString().slice(0, 10) === dayStr;
      });
    });
    const totalThisWeek = weekLogs.flat().length;
    return { client, uid, weekLogs, totalThisWeek };
  }).sort((a, b) => b.totalThisWeek - a.totalThisWeek);

  // ── Main progress view ──
  return (
    <div>
      {/* Header + client selector */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 }}>
        <div>
          <div style={S.sectionTitle}>PROGRESS</div>
          <div style={S.sectionSub}>
            {selectedClient ? (selectedClient.name || selectedClient.email)?.toUpperCase() : "ALL CLIENTS · LAST 7 DAYS"}
          </div>
        </div>
        <select value={filterClient}
          onChange={e => { setFilterClient(e.target.value); onSelectClient(e.target.value || null); }}
          style={{ ...S.input, width: "auto", minWidth: 200, fontFamily: F.body, fontSize: 13 }}>
          <option value="">All Clients</option>
          {clients.map(c => (
            <option key={c.id} value={c.userId || c.id}>{c.name || c.email}</option>
          ))}
        </select>
      </div>

      {/* Per-client weekly tracker — shown when no client selected */}
      {!filterClient && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
          {clientWeekData.map(({ client: cl, weekLogs, totalThisWeek }) => (
            <div key={cl.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "16px 20px", cursor: "pointer" }}
              onClick={() => { setFilterClient(cl.userId || cl.id); onSelectClient(cl.userId || cl.id); }}
              onMouseEnter={e => e.currentTarget.style.borderColor = C.accent + "44"}
              onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 20, fontFamily: F.display }}>{cl.name || cl.email}</div>
                  <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>{totalThisWeek} workout{totalThisWeek !== 1 ? "s" : ""} this week</div>
                </div>
                <div style={{ fontSize: 32, fontFamily: F.display, color: totalThisWeek > 0 ? C.accent : C.textDim }}>{totalThisWeek}</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
                {weekLogs.map((dayLogs, di) => (
                  <div key={di} style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, marginBottom: 4, letterSpacing: "0.05em" }}>
                      {last7[di].toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}
                    </div>
                    <div style={{ width: "100%", aspectRatio: "1", borderRadius: 8,
                      background: dayLogs.length > 0 ? C.accent : C.surface,
                      border: `1px solid ${dayLogs.length > 0 ? C.accent : C.border}`,
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      {dayLogs.length > 0 ? (
                        <>
                          <div style={{ fontSize: 12, fontFamily: F.display, color: "#000", fontWeight: 700 }}>✓</div>
                          <div style={{ fontSize: 8, fontFamily: F.body, color: "#000", opacity: 0.7, lineHeight: 1.1, maxWidth: "90%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {dayLogs[0].workoutName}
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: 10, color: C.textDim }}>—</div>
                      )}
                    </div>
                    <div style={{ fontSize: 8, fontFamily: F.body, color: C.textDim, marginTop: 2 }}>
                      {last7[di].getDate()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {clients.length === 0 && (
            <div style={{ textAlign: "center", padding: "48px 0", color: C.textMuted, fontFamily: F.body, fontSize: 13 }}>No clients added yet</div>
          )}
        </div>
      )}

      {/* Sub-tabs — only when a client is selected */}
      {filterClient && (
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {[["analytics","📈 ANALYTICS"],["habits","🔥 HABITS"],["perf","🎯 GOALS"],["history","📋 HISTORY"]].map(([id, label]) => (
            <button key={id} onClick={() => setProgressSubTab(id)}
              style={{ ...S.btn(progressSubTab === id ? "primary" : "ghost"), fontSize: 12, padding: "7px 14px" }}>
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Analytics */}
      {filterClient && progressSubTab === "analytics" && (() => {
        const client = clients.find(c => c.id === filterClient || c.userId === filterClient);
        if (!client) return null;
        return (
          <ClientAnalytics
            client={client}
            workoutLogs={workoutLogs}
            weightLog={clientWeightLogs[client.userId] || []}
            userData={clientUserData[client.userId]}
          />
        );
      })()}

      {/* Habits */}
      {filterClient && progressSubTab === "habits" && (() => {
        const client = clients.find(c => c.id === filterClient || c.userId === filterClient);
        if (!client) return null;
        return <HabitAssignment client={client} clientUserData={clientUserData} onClose={null} />;
      })()}

      {/* Perf goals */}
      {filterClient && progressSubTab === "perf" && (() => {
        const client = clients.find(c => c.id === filterClient || c.userId === filterClient);
        if (!client) return null;
        return (
          <PerfGoalAssignment
            client={client}
            workoutLogs={workoutLogs}
            clientUserData={clientUserData}
            onClose={null}
          />
        );
      })()}

      {/* History / exercise tracker — default view or explicit history tab */}
      {(!filterClient || progressSubTab === "history") && (
        <>
          {/* Stats row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 }}>
            <StatCard label="Total Sessions" value={clientLogs.length} color={C.accent} />
            <StatCard label="Exercises Tracked" value={allExercises.length} color={C.accentBlue} />
            <StatCard label="This Month" value={clientLogs.filter(l => {
              const d = l.completedAt?.toDate ? l.completedAt.toDate() : new Date(l.completedAt || 0);
              return (Date.now() - d.getTime()) < 30 * 24 * 60 * 60 * 1000;
            }).length} color={C.accentGreen} sub="workouts" />
          </div>

          {/* Client data panel */}
          {filterClient && (() => {
            const uid      = resolveUserId(filterClient);
            const userData = uid ? clientUserData[uid] : null;
            const wl       = uid ? clientWeightLogs[uid] : null;
            if (!userData && !wl?.length) return null;
            const latestWeight = wl?.[0]?.weight;
            const goalWeight   = userData?.profile?.goalWeight;
            const todayKey     = new Date().toISOString().slice(0, 10);
            const wb           = userData?.wellbeing?.[todayKey] || {};
            const goals        = (userData?.goals || []).filter(g => g.selected);
            const perfGoals    = (userData?.perfGoals || []).filter(g => g.exercise);
            const profile      = userData?.profile || {};
            return (
              <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12,
                padding: "16px 20px", marginBottom: 20 }}>
                <div style={{ fontSize: 14, fontFamily: F.display, letterSpacing: "0.08em",
                  marginBottom: 14, color: C.textMuted }}>CLIENT DATA</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
                  {profile.height && (
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.12em" }}>HEIGHT</div>
                      <div style={{ fontSize: 18, fontFamily: F.display, color: C.text, marginTop: 2 }}>{profile.height}</div>
                    </div>
                  )}
                  {profile.age && (
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.12em" }}>AGE</div>
                      <div style={{ fontSize: 18, fontFamily: F.display, color: C.text, marginTop: 2 }}>{profile.age}</div>
                    </div>
                  )}
                  {latestWeight && (
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.12em" }}>WEIGHT</div>
                      <div style={{ fontSize: 18, fontFamily: F.display, color: C.accent, marginTop: 2 }}>{latestWeight} lbs</div>
                    </div>
                  )}
                  {goalWeight && (
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.12em" }}>GOAL WT</div>
                      <div style={{ fontSize: 18, fontFamily: F.display, color: C.accentBlue, marginTop: 2 }}>{goalWeight} lbs</div>
                    </div>
                  )}
                </div>
                {Object.keys(wb).length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700,
                      letterSpacing: "0.12em", marginBottom: 8 }}>TODAY'S CHECK-IN</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      {[["energy","⚡"],["sleep","😴"],["soreness","💪"],["stress","🧠"]].map(([k, icon]) =>
                        wb[k] ? (
                          <div key={k} style={{ flex: 1, textAlign: "center", background: C.surface,
                            borderRadius: 8, padding: "8px 4px" }}>
                            <div style={{ fontSize: 16 }}>{icon}</div>
                            <div style={{ fontSize: 16, fontFamily: F.display, color: C.accent }}>{wb[k]}</div>
                            <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, letterSpacing: "0.1em" }}>
                              {k.toUpperCase()}
                            </div>
                          </div>
                        ) : null
                      )}
                    </div>
                  </div>
                )}
                {goals.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700,
                      letterSpacing: "0.12em", marginBottom: 6 }}>CLIENT GOALS</div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {goals.map((g, i) => (
                        <span key={i} style={{ fontSize: 11, fontFamily: F.body, background: C.accentBlue + "20",
                          color: C.accentBlue, border: `1px solid ${C.accentBlue}33`, borderRadius: 20, padding: "3px 10px" }}>
                          {g.name}{g.deadline ? ` · ${new Date(g.deadline).toLocaleDateString("en-US", { month: "short", year: "numeric" })}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {perfGoals.length > 0 && (
                  <div>
                    <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700,
                      letterSpacing: "0.12em", marginBottom: 6 }}>PERFORMANCE GOALS</div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {perfGoals.map((g, i) => (
                        <span key={i} style={{ fontSize: 11, fontFamily: F.body, background: C.accent + "20",
                          color: C.accent, border: `1px solid ${C.accent}33`, borderRadius: 20, padding: "3px 10px" }}>
                          {g.exercise} → {g.goalWeight} lbs
                          {g.deadline ? ` · ${new Date(g.deadline).toLocaleDateString("en-US", { month: "short", year: "numeric" })}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {wl?.length > 0 && (
                  <div style={{ marginTop: 12, borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
                    <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted, fontWeight: 700,
                      letterSpacing: "0.12em", marginBottom: 8 }}>WEIGHT LOG</div>
                    <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                      {wl.slice(0, 8).map((e, i) => (
                        <div key={i} style={{ flexShrink: 0, textAlign: "center" }}>
                          {e.photoUrls?.[0] && (
                            <img src={e.photoUrls[0]} alt="" style={{ width: 44, height: 44,
                              borderRadius: 8, objectFit: "cover", marginBottom: 4 }} />
                          )}
                          <div style={{ fontSize: 13, fontFamily: F.display, color: i === 0 ? C.accent : C.text }}>
                            {e.weight} lbs
                          </div>
                          <div style={{ fontSize: 9, fontFamily: F.body, color: C.textMuted }}>{e.date}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Exercise tracker */}
          <div style={{ marginBottom: 20 }}>
            <label style={S.label}>EXERCISE PROGRESS TRACKER</label>
            <select value={selectedExercise} onChange={e => setSelectedExercise(e.target.value)}
              style={{ ...S.input, fontFamily: F.body }}>
              <option value="">— Select an exercise to track —</option>
              {allExercises.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>

          {selectedExercise && exerciseHistory.length > 0 && (
            <>
              <div style={{ ...S.card, border: `1px solid ${C.accent}44`, marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em" }}>
                      BEST — {selectedExercise.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 56, fontFamily: F.display, color: C.accent, lineHeight: 1, marginTop: 4 }}>
                      {maxWeight > 0 ? maxWeight : "–"}{" "}
                      <span style={{ fontSize: 24, color: C.textMuted }}>LBS</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>SESSIONS</div>
                    <div style={{ fontSize: 40, fontFamily: F.display, color: C.accentBlue }}>
                      {exerciseHistory.length}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {exerciseHistory.slice(-8).map((entry, i, arr) => {
                    const pct = maxWeight > 0 ? (entry.topWeight / maxWeight) * 100 : 0;
                    const isLatest = i === arr.length - 1;
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, minWidth: 55 }}>
                          {entry.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </div>
                        <div style={{ flex: 1, height: 6, background: C.surface, borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ height: "100%", borderRadius: 3,
                            background: isLatest ? C.accent : C.accentBlue + "88",
                            width: `${pct}%`, transition: "width 0.5s ease" }} />
                        </div>
                        <div style={{ fontSize: 13, fontFamily: F.display,
                          color: isLatest ? C.accent : C.text, minWidth: 65, textAlign: "right" }}>
                          {entry.topWeight > 0 ? `${entry.topWeight}lbs` : "–"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={S.card}>
                <div style={{ fontSize: 16, fontFamily: F.display, marginBottom: 12 }}>SESSION BREAKDOWN</div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: F.body, fontSize: 12 }}>
                  <thead>
                    <tr>
                      {["DATE","WORKOUT","TOP WEIGHT","REPS","SETS DONE",""].map(h => (
                        <th key={h} style={{ textAlign: "left", color: C.textMuted, fontWeight: 700,
                          letterSpacing: "0.1em", paddingBottom: 10, fontSize: 10,
                          borderBottom: `1px solid ${C.border}` }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {exerciseHistory.slice().reverse().map((entry, i) => (
                      <tr key={i} style={{ borderTop: `1px solid ${C.border}` }}>
                        <td style={{ padding: "10px 0", color: C.textMuted }}>
                          {entry.date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" })}
                        </td>
                        <td style={{ padding: "10px 0", fontFamily: F.display, fontSize: 14 }}>{entry.workoutName}</td>
                        <td style={{ padding: "10px 0", fontFamily: F.display, fontSize: 16,
                          color: i === 0 ? C.accent : C.text }}>
                          {entry.topWeight > 0 ? entry.topWeight : "–"}{" "}
                          <span style={{ fontSize: 10, color: C.textMuted }}>lbs</span>
                        </td>
                        <td style={{ padding: "10px 0", color: C.textMuted }}>{entry.topReps || "–"}</td>
                        <td style={{ padding: "10px 0", color: C.accentGreen }}>{entry.completedSets}</td>
                        <td style={{ padding: "10px 0" }}>
                          <button onClick={() => setDetailedLog(entry.logId)}
                            style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6,
                              padding: "4px 10px", color: C.textMuted, cursor: "pointer",
                              fontSize: 11, fontFamily: F.body }}>VIEW</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* All workouts list */}
          {!selectedExercise && (
            <>
              <div style={{ fontSize: 18, fontFamily: F.display, marginBottom: 12 }}>ALL WORKOUTS</div>
              {clientLogs.length === 0 ? (
                <div style={{ textAlign: "center", padding: "48px 0", color: C.textMuted,
                  fontFamily: F.body, fontSize: 13 }}>No workout history yet</div>
              ) : clientLogs.slice(0, 30).map((log, i) => {
                const client = clients.find(c => c.userId === log.userId || c.id === log.userId);
                return (
                  <div key={log.id || i} onClick={() => setDetailedLog(log.id)}
                    style={{ ...S.card, cursor: "pointer", display: "flex",
                      justifyContent: "space-between", alignItems: "center" }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = C.borderLight}
                    onMouseLeave={e => e.currentTarget.style.borderColor = C.border}
                  >
                    <div>
                      <div style={{ fontSize: 16, fontFamily: F.display }}>{log.workoutName}</div>
                      <div style={{ fontSize: 11, fontFamily: F.body, color: C.accentBlue, marginTop: 1 }}>
                        {client?.name || client?.email || "Unknown client"}
                      </div>
                      <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, marginTop: 1 }}>
                        {fmtDate(log.completedAt)}
                        {log.duration ? ` · ${Math.floor(log.duration / 60)}min` : ""}
                        {log.exercises ? ` · ${log.exercises.length} exercises` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {log.rating && (
                        <div style={{ fontFamily: F.display, fontSize: 18, color: C.accent }}>{log.rating}★</div>
                      )}
                      <div style={{ color: C.textDim, fontSize: 20 }}>›</div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </>
      )}
    </div>
  );
}

// ─── Trainer Tab (In-Person Coaching) ─────────────────────────────────────────
function TrainerTab({ clients, workoutLogs }) {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientProgram, setClientProgram] = useState(null);
  const [activeDay, setActiveDay] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionLog, setSessionLog] = useState({});
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [restTimer, setRestTimer] = useState(null);
  const [restTimeLeft, setRestTimeLeft] = useState(0);
  const [expandedEx, setExpandedEx] = useState(new Set());
  const [sessionSaved, setSessionSaved] = useState(false);
  const [exerciseNotes, setExerciseNotes] = useState({});
  const [customRestTimes, setCustomRestTimes] = useState({});
  const [now, setNow] = useState(Date.now());
  const [showExSearch, setShowExSearch] = useState(false);
  const [exSearchQuery, setExSearchQuery] = useState("");
  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownPhase, setCooldownPhase] = useState("inhale"); // inhale|holdIn|exhale|holdOut
  const [cooldownTimer, setCooldownTimer] = useState(0);
  const [cooldownCycles, setCooldownCycles] = useState(0);
  const restInterval = useRef(null);
  const tickRef = useRef(null);
  const cooldownRef = useRef(null);

  useEffect(() => {
    getDocs(collection(db, "programs")).then(snap => {
      setPrograms(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  // Elapsed time ticker
  useEffect(() => {
    if (sessionActive) {
      tickRef.current = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(tickRef.current);
    }
  }, [sessionActive]);

  // Rest timer countdown
  useEffect(() => {
    if (restTimer && restTimeLeft > 0) {
      restInterval.current = setInterval(() => {
        setRestTimeLeft(prev => {
          if (prev <= 1) { clearInterval(restInterval.current); setRestTimer(null); return 0; }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(restInterval.current);
    }
  }, [restTimer]);

  const selectClient = (client) => {
    setSelectedClient(client);
    const prog = programs.find(p => p.assignedClientId === client.id);
    setClientProgram(prog || null);
    setActiveDay(0);
    setSessionActive(false);
    setSessionLog({});
    setSessionSaved(false);
  };

  const getLastWeight = (exerciseName) => {
    const clientId = selectedClient?.userId || selectedClient?.id;
    const clientLogsSorted = workoutLogs
      .filter(l => l.userId === clientId)
      .sort((a, b) => {
        const da = a.completedAt?.toDate ? a.completedAt.toDate() : new Date(a.completedAt || 0);
        const db2 = b.completedAt?.toDate ? b.completedAt.toDate() : new Date(b.completedAt || 0);
        return db2 - da;
      });
    for (const log of clientLogsSorted) {
      if (!log.exercises) continue;
      for (const ex of log.exercises) {
        if (ex.name === exerciseName && ex.sets) {
          const lastSet = [...ex.sets].reverse().find(s => s.completed && parseFloat(s.weight) > 0);
          if (lastSet) return lastSet.weight;
        }
      }
    }
    return null;
  };

  // Per-set weights from last session for ghost preview
  const getLastWeightsPerSet = (exerciseName) => {
    const clientId = selectedClient?.userId || selectedClient?.id;
    const clientLogsSorted = workoutLogs
      .filter(l => l.userId === clientId)
      .sort((a, b) => {
        const da = a.completedAt?.toDate ? a.completedAt.toDate() : new Date(a.completedAt || 0);
        const db2 = b.completedAt?.toDate ? b.completedAt.toDate() : new Date(b.completedAt || 0);
        return db2 - da;
      });
    for (const log of clientLogsSorted) {
      if (!log.exercises) continue;
      const match = log.exercises.find(e => e.name === exerciseName);
      if (match && match.sets) return match.sets.map(s => s.weight || "");
    }
    return [];
  };

  // Personal bests for client
  const getPersonalBest = (exerciseName) => {
    const clientId = selectedClient?.userId || selectedClient?.id;
    let best = { weight: 0, date: null };
    workoutLogs
      .filter(l => l.userId === clientId)
      .forEach(log => {
        if (!log.exercises) return;
        log.exercises.forEach(ex => {
          if (ex.name !== exerciseName || !ex.sets) return;
          ex.sets.forEach(s => {
            const w = parseFloat(s.weight) || 0;
            if (w > best.weight) {
              best = { weight: w, date: log.completedAt };
            }
          });
        });
      });
    return best.weight > 0 ? best : null;
  };

  // All exercise names for search
  const getAllExerciseNames = () => {
    const clientId = selectedClient?.userId || selectedClient?.id;
    const names = new Set();
    workoutLogs
      .filter(l => l.userId === clientId)
      .forEach(log => {
        if (!log.exercises) return;
        log.exercises.forEach(ex => { if (ex.name) names.add(ex.name); });
      });
    return [...names].sort();
  };

  const startSession = () => {
    if (!clientProgram) return;
    const days = clientProgram.days || [];
    const day = days[activeDay];
    if (!day) return;
    const log = {};
    (day.blocks || []).forEach((block, bi) => {
      (block.exercises || []).forEach((ex, ei) => {
        const key = `${bi}-${ei}`;
        const setsArr = Array.isArray(ex.sets) ? ex.sets : [];
        const numSets = setsArr.length > 0 ? setsArr.length : (typeof ex.sets === "number" ? ex.sets : 3);
        log[key] = {
          sets: Array.from({ length: numSets }, (_, si) => ({
            weight: "",
            reps: Array.isArray(ex.sets) && ex.sets[si]?.reps ? String(ex.sets[si].reps) : (ex.reps ? String(ex.reps) : ""),
            completed: false
          })),
        };
      });
    });
    setSessionLog(log);
    setSessionStartTime(new Date());
    setSessionActive(true);
    setSessionSaved(false);
    setNow(Date.now());
  };

  const toggleSet = (key, si) => {
    setSessionLog(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[key].sets[si].completed = !updated[key].sets[si].completed;
      return updated;
    });
  };

  const updateSetField = (key, si, field, value) => {
    setSessionLog(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[key].sets[si][field] = value;
      // Auto-fill weight for next sets from first set
      if (field === "weight" && si === 0) {
        updated[key].sets.forEach((s, i) => {
          if (i > 0 && !s.completed && !s.weight) s.weight = value;
        });
      }
      // Auto-complete: mark done when both weight and reps filled
      if (field === "weight" || field === "reps") {
        const s = updated[key].sets[si];
        const hasWeight = field === "weight" ? String(value).trim() !== "" : String(s.weight).trim() !== "";
        const hasReps = field === "reps" ? String(value).trim() !== "" : String(s.reps).trim() !== "";
        if (hasWeight && hasReps && !s.completed) {
          updated[key].sets[si].completed = true;
        }
        if ((!hasWeight || !hasReps) && s.completed) {
          updated[key].sets[si].completed = false;
        }
      }
      return updated;
    });
  };

  const addSet = (key) => {
    setSessionLog(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[key].sets.push({ weight: "", reps: "", completed: false });
      return updated;
    });
  };

  const startRest = (seconds) => {
    clearInterval(restInterval.current);
    setRestTimeLeft(seconds || 60);
    setRestTimer(Date.now());
  };

  const fmtTimer = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const completedSetsCount = Object.values(sessionLog).reduce((a, ex) => a + ex.sets.filter(s => s.completed).length, 0);
  const totalSetsCount = Object.values(sessionLog).reduce((a, ex) => a + ex.sets.length, 0);
  const elapsedMin = sessionStartTime ? Math.floor((now - sessionStartTime) / 60000) : 0;
  const elapsedSec = sessionStartTime ? Math.floor((now - sessionStartTime) / 1000) : 0;
  const elapsedDisplay = `${Math.floor(elapsedSec / 60)}:${String(elapsedSec % 60).padStart(2, '0')}`;

  const saveSession = async () => {
    if (!selectedClient || !clientProgram) return;
    const day = (clientProgram.days || [])[activeDay];
    if (!day) return;
    const exercises = [];
    (day.blocks || []).forEach((block, bi) => {
      (block.exercises || []).forEach((ex, ei) => {
        const key = `${bi}-${ei}`;
        const exLog = sessionLog[key];
        if (exLog) {
          const noteKey = `${bi}-${ei}`;
          exercises.push({
            name: ex.name,
            blockLabel: block.label || String.fromCharCode(65 + bi),
            sets: exLog.sets,
            notes: exerciseNotes[noteKey] || "",
          });
        }
      });
    });
    const logDoc = {
      userId: selectedClient.userId || selectedClient.id,
      programId: clientProgram.id,
      programName: clientProgram.name,
      workoutName: day.name || `Day ${activeDay + 1}`,
      dayIndex: activeDay,
      exercises,
      completedAt: serverTimestamp(),
      startedAt: sessionStartTime.toISOString(),
      duration: Math.floor((Date.now() - sessionStartTime) / 1000),
      loggedBy: "coach",
    };
    try {
      await addDoc(collection(db, "workoutLogs"), logDoc);
      setSessionSaved(true);
    } catch (err) {
      console.error("Save session error:", err);
    }
  };

  // ── Client Selection ──
  if (!selectedClient) {
    return (
      <div>
        <div style={{ marginBottom: 24 }}>
          <div style={S.sectionTitle}>TRAIN</div>
          <div style={S.sectionSub}>SELECT A CLIENT FOR AN IN-PERSON SESSION</div>
        </div>
        {loading ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: C.textMuted, fontFamily: F.display }}>LOADING...</div>
        ) : clients.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <div style={{ fontSize: 48, fontFamily: F.display, color: C.textDim }}>0</div>
            <div style={{ fontFamily: F.body, color: C.textMuted, fontSize: 13 }}>No clients yet. Add clients from the Clients tab.</div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
            {clients.map(c => {
              const prog = programs.find(p => p.assignedClientId === c.id);
              const lastLog = workoutLogs.find(l => l.userId === (c.userId || c.id));
              return (
                <div key={c.id} onClick={() => selectClient(c)}
                  style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = C.accent + "66"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: "50%", background: C.accent + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontFamily: F.display, color: C.accent, overflow: "hidden" }}>
                      {c.photoUrl ? <img src={c.photoUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (c.name || "?")[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 18, fontFamily: F.display }}>{(c.name || "Unknown").toUpperCase()}</div>
                      <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted }}>{c.email}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, fontFamily: F.body, color: prog ? C.accentGreen : C.textDim }}>
                    {prog ? `◆ ${prog.name}` : "No program assigned"}
                  </div>
                  {lastLog && <div style={{ fontSize: 10, fontFamily: F.body, color: C.textDim, marginTop: 4 }}>Last: {fmtDate(lastLog.completedAt)}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── No Program Assigned ──
  if (!clientProgram) {
    return (
      <div>
        <button onClick={() => setSelectedClient(null)} style={{ ...S.btn("ghost"), fontSize: 12, padding: "6px 14px", marginBottom: 20 }}>← BACK</button>
        <div style={{ textAlign: "center", padding: "60px 0" }}>
          <div style={{ fontSize: 48, fontFamily: F.display, color: C.textDim }}>—</div>
          <div style={{ fontFamily: F.display, fontSize: 22, marginTop: 12 }}>NO PROGRAM ASSIGNED</div>
          <div style={{ fontFamily: F.body, color: C.textMuted, fontSize: 13, marginTop: 8 }}>
            Assign a program to {selectedClient.name || "this client"} from the Programs tab first.
          </div>
        </div>
      </div>
    );
  }

  const days = clientProgram.days || [];
  const day = days[activeDay];

  // ── Active Session (Logging Sets) ──
  if (sessionActive && day) {
    return (
      <div>
        {/* Live header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: C.accentGreen, animation: "pulse 2s infinite" }} />
            <span style={{ fontSize: 32, fontFamily: F.display, color: C.accentGreen }}>LIVE</span>
            <span style={{ fontSize: 24, fontFamily: F.display }}>{(selectedClient.name || "").toUpperCase()}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 20, fontFamily: F.body, fontSize: 12, color: C.textMuted }}>
            <span style={{ fontSize: 28, fontFamily: F.display, color: C.text, letterSpacing: "0.05em" }}>⏱ {elapsedDisplay}</span>
            <span style={{ color: C.accent, fontFamily: F.display, fontSize: 18 }}>{completedSetsCount}/{totalSetsCount} <span style={{ fontSize: 10, color: C.textMuted }}>SETS</span></span>
          </div>
        </div>
        <div style={{ fontFamily: F.body, fontSize: 11, color: C.textDim, marginBottom: 16, letterSpacing: "0.1em" }}>
          {clientProgram.name.toUpperCase()} → {(day.name || `DAY ${activeDay + 1}`).toUpperCase()}
        </div>

        {/* Rest Timer */}
        {restTimer && (
          <div style={{ background: C.accent + "15", border: `1px solid ${C.accent}33`, borderRadius: 10, padding: "12px 20px", marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: F.display, fontSize: 14, color: C.accent, letterSpacing: "0.1em" }}>REST TIMER</span>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 32, fontFamily: F.display, color: restTimeLeft <= 10 ? C.accentRed : C.text }}>{fmtTimer(restTimeLeft)}</span>
              <button onClick={() => { clearInterval(restInterval.current); setRestTimer(null); setRestTimeLeft(0); }} style={{ ...S.btn("ghost"), fontSize: 11, padding: "4px 10px" }}>✕</button>
            </div>
          </div>
        )}
        {!restTimer && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
            <span style={{ fontFamily: F.display, fontSize: 12, color: C.textMuted, letterSpacing: "0.1em" }}>QUICK REST:</span>
            {[30, 60, 90, 120].map(sec => (
              <button key={sec} onClick={() => startRest(sec)} style={{ ...S.btn("ghost"), fontSize: 12, padding: "6px 12px" }}>{sec}s</button>
            ))}
            <input
              type="number" placeholder="Custom" min="5" max="600"
              style={{ ...S.input, width: 90, padding: "6px 10px", fontSize: 12, fontFamily: F.body }}
              onKeyDown={e => { if (e.key === "Enter" && e.target.value) { const v = parseInt(e.target.value); if (v > 0) startRest(v); e.target.value = ""; } }}
            />
          </div>
        )}

        {/* Warm-Up */}
        {(day.warmup || day.warmUp) && (
          <div style={{ marginBottom: 20, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 }}>
            <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentOrange || "#FF8C00", letterSpacing: "0.15em", marginBottom: 10 }}>
              WARM-UP
            </div>
            {(Array.isArray(day.warmup || day.warmUp) ? (day.warmup || day.warmUp) : [day.warmup || day.warmUp]).map((item, wi) => (
              <div key={wi} style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${C.accentOrange || "#FF8C00"}33` }}>
                {typeof item === "string" ? item : (item.name || item.exercise || "Warm-up exercise")}{item.duration ? ` · ${item.duration}` : ""}{item.notes ? ` — ${item.notes}` : ""}
              </div>
            ))}
          </div>
        )}

        {/* Exercise Blocks */}
        {(day.blocks || []).map((block, bi) => (
          <div key={bi} style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <div style={{ fontSize: 12, fontFamily: F.display, color: C.accent, letterSpacing: "0.15em" }}>
                BLOCK {String.fromCharCode(65 + bi)}{block.label ? ` — ${block.label.toUpperCase()}` : ""}
              </div>
              <button onClick={() => {
                const keys = (block.exercises || []).map((_, ei) => `${bi}-${ei}`);
                setExpandedEx(prev => {
                  const next = new Set(prev);
                  const allOpen = keys.every(k => next.has(k));
                  if (allOpen) keys.forEach(k => next.delete(k));
                  else keys.forEach(k => next.add(k));
                  return next;
                });
              }} style={{ ...S.btn("ghost"), fontSize: 10, padding: "4px 10px" }}>
                {(block.exercises || []).every((_, ei) => expandedEx.has(`${bi}-${ei}`)) ? "COLLAPSE ALL" : "EXPAND ALL"}
              </button>
            </div>
            {(block.exercises || []).map((ex, ei) => {
              const key = `${bi}-${ei}`;
              const exLog = sessionLog[key];
              if (!exLog) return null;
              const allDone = exLog.sets.every(s => s.completed);
              const isExpanded = expandedEx.has(key);
              const lastWeight = getLastWeight(ex.name);

              return (
                <div key={key} style={{ background: allDone ? C.accentGreen + "08" : C.card, border: `1px solid ${allDone ? C.accentGreen + "44" : C.border}`, borderRadius: 10, marginBottom: 8, overflow: "hidden", transition: "all 0.2s" }}>
                  {/* Exercise Header */}
                  <div onClick={() => setExpandedEx(prev => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next; })}
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", cursor: "pointer" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: allDone ? C.accentGreen : C.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontFamily: F.display, color: allDone ? "#000" : C.textMuted }}>
                        {allDone ? "✓" : `${String.fromCharCode(65 + bi)}${ei + 1}`}
                      </div>
                      <div>
                        <div style={{ fontSize: 18, fontFamily: F.display, letterSpacing: "0.03em", fontWeight: 700 }}>{(ex.name || "UNNAMED").toUpperCase()}</div>
                        <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, marginTop: 2 }}>
                          {exLog.sets.filter(s => s.completed).length}/{exLog.sets.length} sets{lastWeight ? ` · Last: ${lastWeight} lbs` : ""}
                          {(() => { const pb = getPersonalBest(ex.name); return pb ? ` · PR: ${pb.weight} lbs` : ""; })()}
                        </div>
                      </div>
                    </div>
                    <span style={{ color: C.textDim, fontSize: 14 }}>{isExpanded ? "▾" : "▸"}</span>
                  </div>

                  {/* Expanded Logger */}
                  {isExpanded && (
                    <div style={{ padding: "0 18px 16px", borderTop: `1px solid ${C.border}` }}>
                      {ex.coachNotes && (
                        <div style={{ fontSize: 12, fontFamily: F.body, color: C.accent, padding: "10px 0 8px", fontStyle: "italic", borderBottom: `1px solid ${C.border}`, marginBottom: 10 }}>
                          {ex.coachNotes}
                        </div>
                      )}
                      {/* Prescribed — prominent reps display */}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                        {Array.isArray(ex.sets) ? ex.sets.map((s, si) => (
                          <div key={si} style={{ background: C.surface, borderRadius: 6, padding: "6px 10px", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 10, fontFamily: F.display, color: C.textDim }}>Set {si+1}</span>
                            <span style={{ fontSize: 14, fontFamily: F.display, color: C.accent }}>{s.reps || ex.reps || "?"}</span>
                            <span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted }}>reps</span>
                            {s.weight && <><span style={{ fontSize: 10, color: C.textDim }}>×</span><span style={{ fontSize: 14, fontFamily: F.display, color: C.text }}>{s.weight}</span><span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted }}>lbs</span></>}
                          </div>
                        )) : (
                          <div style={{ background: C.surface, borderRadius: 6, padding: "6px 10px", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 14, fontFamily: F.display, color: C.accent }}>{ex.sets || 3}</span>
                            <span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted }}>sets</span>
                            {ex.reps && <><span style={{ fontSize: 10, color: C.textDim }}>×</span><span style={{ fontSize: 14, fontFamily: F.display, color: C.accent }}>{ex.reps}</span><span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted }}>reps</span></>}
                          </div>
                        )}
                        {ex.tempo && <div style={{ background: C.accentBlue + "1A", borderRadius: 6, padding: "6px 10px", border: `1px solid ${C.accentBlue}33`, fontSize: 11, fontFamily: F.body, color: C.accentBlue }}>Tempo: {ex.tempo}</div>}
                        {ex.rpe && <div style={{ background: (C.accentOrange || "#FF8C00") + "1A", borderRadius: 6, padding: "6px 10px", border: `1px solid ${(C.accentOrange || "#FF8C00")}33`, fontSize: 11, fontFamily: F.body, color: C.accentOrange || "#FF8C00" }}>RPE: {ex.rpe}</div>}
                        {ex.rir && <div style={{ background: C.textDim + "1A", borderRadius: 6, padding: "6px 10px", border: `1px solid ${C.textDim}33`, fontSize: 11, fontFamily: F.body, color: C.textMuted }}>RIR: {ex.rir}</div>}
                      </div>
                      {/* Set Grid */}
                      <div style={{ display: "grid", gridTemplateColumns: "36px 1fr 1fr 32px 44px", gap: "6px 8px", alignItems: "center", fontSize: 12, fontFamily: F.body, marginBottom: 10 }}>
                        <div style={{ color: C.textDim, fontWeight: 700, fontSize: 10, letterSpacing: "0.1em" }}>SET</div>
                        <div style={{ color: C.textDim, fontWeight: 700, fontSize: 10, letterSpacing: "0.1em" }}>WEIGHT</div>
                        <div style={{ color: C.textDim, fontWeight: 700, fontSize: 10, letterSpacing: "0.1em" }}>REPS</div>
                        <div style={{ color: C.textDim, fontWeight: 700, fontSize: 10, letterSpacing: "0.1em", textAlign: "center" }}></div>
                        <div style={{ color: C.textDim, fontWeight: 700, fontSize: 10, letterSpacing: "0.1em", textAlign: "center" }}>REST</div>
                        {(() => { const prevWeights = getLastWeightsPerSet(ex.name); return exLog.sets.map((s, si) => {
                          const ghostWeight = prevWeights[si] || "";
                          return (
                          <React.Fragment key={si}>
                            <div style={{ fontSize: 14, fontFamily: F.display, color: s.completed ? C.accentGreen : C.textMuted }}>{si + 1}</div>
                            <input value={s.weight} onChange={e => updateSetField(key, si, "weight", e.target.value)}
                              placeholder={ghostWeight ? String(ghostWeight) : (Array.isArray(ex.sets) && ex.sets[si]?.weight || "lbs")}
                              type="number" inputMode="decimal"
                              style={{ ...S.input, padding: "8px 10px", fontSize: 14, fontFamily: F.display, background: C.surface, border: `1px solid ${s.completed ? C.accentGreen + "66" : C.border}` }} />
                            <input value={s.reps} onChange={e => updateSetField(key, si, "reps", e.target.value)}
                              placeholder={Array.isArray(ex.sets) && ex.sets[si]?.reps ? String(ex.sets[si].reps) : (ex.reps ? String(ex.reps) : "reps")}
                              type="number" inputMode="numeric"
                              style={{ ...S.input, padding: "8px 10px", fontSize: 14, fontFamily: F.display, background: C.surface, border: `1px solid ${s.completed ? C.accentGreen + "66" : C.border}` }} />
                            <div style={{ textAlign: "center" }}>
                              <div style={{ width: 28, height: 28, borderRadius: "50%", background: s.completed ? C.accentGreen : "transparent", border: `2px solid ${s.completed ? C.accentGreen : C.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
                                {s.completed && <span style={{ color: "#000", fontSize: 12, fontWeight: 700 }}>✓</span>}
                              </div>
                            </div>
                            <div style={{ textAlign: "center" }}>
                              <button onClick={() => startRest(customRestTimes[key] || ex.rest || 60)}
                                style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 6, padding: "4px 8px", cursor: "pointer", color: C.textMuted, fontSize: 11, fontFamily: F.display }}>
                                ⏱
                              </button>
                            </div>
                          </React.Fragment>
                          );
                        }); })()}
                      </div>
                      {(() => { const pw = getLastWeightsPerSet(ex.name); return pw.length > 0 && pw.some(w => w) ? (
                        <div style={{ fontSize: 10, fontFamily: F.body, color: C.textDim, marginBottom: 6, fontStyle: "italic" }}>
                          Last session: {pw.filter(w => w).map((w, i) => `Set ${i+1}: ${w} lbs`).join(" · ")}
                        </div>
                      ) : null; })()}
                      <button onClick={() => addSet(key)} style={{ ...S.btn("ghost"), fontSize: 11, padding: "4px 10px" }}>+ ADD SET</button>
                      {/* Custom Rest Time Per Exercise */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                        <span style={{ fontSize: 10, fontFamily: F.body, color: C.textDim, letterSpacing: "0.1em" }}>REST:</span>
                        <input type="number" placeholder={String(ex.rest || 60)} min="5" max="600"
                          value={customRestTimes[key] || ""}
                          onChange={e => setCustomRestTimes(prev => ({ ...prev, [key]: parseInt(e.target.value) || 0 }))}
                          style={{ ...S.input, width: 80, padding: "6px 10px", fontSize: 12, fontFamily: F.body }}
                        />
                        <span style={{ fontSize: 10, fontFamily: F.body, color: C.textDim }}>sec</span>
                      </div>
                      {/* Coach Session Notes */}
                      <div style={{ marginTop: 10 }}>
                        <textarea
                          placeholder="Session notes for this exercise..."
                          value={exerciseNotes[key] || ""}
                          onChange={e => setExerciseNotes(prev => ({ ...prev, [key]: e.target.value }))}
                          rows={2}
                          style={{ ...S.input, width: "100%", padding: "8px 10px", fontSize: 12, fontFamily: F.body, resize: "vertical", minHeight: 40, lineHeight: 1.4 }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* Exercise Search + Personal Bests */}
        <button onClick={() => setShowExSearch(!showExSearch)}
          style={{ width: "100%", padding: "10px", borderRadius: 8, border: `1px solid ${C.border}`,
            background: showExSearch ? C.accent : "transparent", color: showExSearch ? "#000" : C.textMuted,
            fontFamily: F.display, fontSize: 13, cursor: "pointer", marginTop: 16, marginBottom: 8, letterSpacing: "0.06em" }}>
          {showExSearch ? "CLOSE" : "🔍 SEARCH EXERCISES & PERSONAL BESTS"}
        </button>
        {showExSearch && (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <input type="text" placeholder="Search exercise..." value={exSearchQuery} onChange={e => setExSearchQuery(e.target.value)}
              style={{ ...S.input, width: "100%", padding: "10px 12px", fontSize: 13, fontFamily: F.body, marginBottom: 10 }} />
            <div style={{ maxHeight: 240, overflowY: "auto" }}>
              {getAllExerciseNames()
                .filter(n => !exSearchQuery || n.toLowerCase().includes(exSearchQuery.toLowerCase()))
                .slice(0, 25)
                .map(name => {
                  const pb = getPersonalBest(name);
                  return (
                    <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                      <div style={{ fontSize: 13, fontFamily: F.body, color: C.text }}>{name}</div>
                      {pb ? (
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: 14, fontFamily: F.display, color: C.accent }}>{pb.weight} lbs</span>
                          <span style={{ fontSize: 10, fontFamily: F.body, color: C.textDim, marginLeft: 6 }}>
                            {pb.date ? (pb.date?.toDate ? pb.date.toDate() : new Date(pb.date)).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, fontFamily: F.body, color: C.textDim }}>No data</span>
                      )}
                    </div>
                  );
                })}
              {getAllExerciseNames().filter(n => !exSearchQuery || n.toLowerCase().includes(exSearchQuery.toLowerCase())).length === 0 && (
                <div style={{ fontSize: 12, fontFamily: F.body, color: C.textDim, textAlign: "center", padding: 16 }}>No exercises found</div>
              )}
            </div>
          </div>
        )}

        {/* Cool-Down with breathing pattern + timer */}
        {(day.cooldown || day.coolDown) && (() => {
          const cd = day.cooldown || day.coolDown;
          const cdObj = typeof cd === "object" && !Array.isArray(cd) ? cd : null;
          const cdExercises = cdObj?.exercises || (Array.isArray(cd) ? cd : [cd]);
          const breathing = cdObj?.breathing || null;
          const pattern = (breathing?.pattern || "4-4-4-4").split("-").map(Number);
          const [inh, hIn, exh, hOut] = [pattern[0]||4, pattern[1]||4, pattern[2]||4, pattern[3]||4];
          const cycleLen = inh + hIn + exh + hOut;
          const phaseLabels = { inhale: "INHALE", holdIn: "HOLD", exhale: "EXHALE", holdOut: "HOLD" };
          const phaseDurations = { inhale: inh, holdIn: hIn, exhale: exh, holdOut: hOut };
          const phaseColors = { inhale: C.accentBlue, holdIn: C.accent, exhale: C.accentGreen, holdOut: C.accent };
          const nextPhase = { inhale: "holdIn", holdIn: "exhale", exhale: "holdOut", holdOut: "inhale" };

          const startCooldownTimer = () => {
            setCooldownActive(true);
            setCooldownPhase("inhale");
            setCooldownTimer(inh);
            setCooldownCycles(0);
            if (cooldownRef.current) clearInterval(cooldownRef.current);
            let phase = "inhale";
            let timer = inh;
            let cycles = 0;
            cooldownRef.current = setInterval(() => {
              timer--;
              if (timer <= 0) {
                phase = nextPhase[phase];
                if (phase === "inhale") cycles++;
                timer = phaseDurations[phase];
                setCooldownPhase(phase);
                setCooldownCycles(cycles);
              }
              setCooldownTimer(timer);
            }, 1000);
          };

          const stopCooldownTimer = () => {
            setCooldownActive(false);
            if (cooldownRef.current) clearInterval(cooldownRef.current);
          };

          return (
          <div style={{ marginBottom: 20, marginTop: 20, background: C.card, border: `1px solid ${C.accentBlue}33`, borderRadius: 10, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentBlue, letterSpacing: "0.15em" }}>
                COOL-DOWN
              </div>
              {breathing && (
                <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted }}>
                  Breathing: <span style={{ color: C.accent, fontFamily: F.display }}>{breathing.pattern || "4-4-4-4"}</span>
                </div>
              )}
            </div>
            {cdExercises.length > 0 && cdExercises.map((item, ci) => (
              <div key={ci} style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${C.accentBlue}33` }}>
                {typeof item === "string" ? item : (item.name || item.exercise || "Cool-down exercise")}{item.duration ? ` · ${item.duration}` : ""}{item.notes ? ` — ${item.notes}` : ""}
              </div>
            ))}
            {breathing?.notes && (
              <div style={{ fontSize: 12, fontFamily: F.body, color: C.accentBlue, marginTop: 8, fontStyle: "italic" }}>{breathing.notes}</div>
            )}
            {/* Breathing Timer */}
            {breathing && (
              <div style={{ marginTop: 12, padding: 14, background: C.surface, borderRadius: 10, border: `1px solid ${C.border}` }}>
                {!cooldownActive ? (
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, marginBottom: 8 }}>
                      {inh}s inhale · {hIn}s hold · {exh}s exhale · {hOut}s hold
                    </div>
                    <button onClick={startCooldownTimer}
                      style={{ ...S.btn("blue"), fontSize: 14, padding: "10px 28px" }}>▶ START BREATHING</button>
                  </div>
                ) : (
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 11, fontFamily: F.body, color: C.textDim, marginBottom: 4, letterSpacing: "0.1em" }}>CYCLE {cooldownCycles + 1}</div>
                    <div style={{ fontSize: 36, fontFamily: F.display, color: phaseColors[cooldownPhase], marginBottom: 4 }}>
                      {phaseLabels[cooldownPhase]}
                    </div>
                    <div style={{ fontSize: 48, fontFamily: F.display, color: C.text, marginBottom: 8 }}>
                      {cooldownTimer}
                    </div>
                    <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 10 }}>
                      {["inhale","holdIn","exhale","holdOut"].map(p => (
                        <div key={p} style={{ width: 10, height: 10, borderRadius: "50%",
                          background: cooldownPhase === p ? phaseColors[p] : C.border, transition: "all 0.3s" }} />
                      ))}
                    </div>
                    <button onClick={stopCooldownTimer}
                      style={{ ...S.btn("ghost"), fontSize: 12, padding: "6px 16px" }}>STOP</button>
                  </div>
                )}
              </div>
            )}
          </div>
          );
        })()}

        {/* Bottom Actions */}
        <div style={{ display: "flex", gap: 12, marginTop: 24, paddingTop: 20, borderTop: `1px solid ${C.border}` }}>
          {!sessionSaved ? (
            <>
              <button onClick={saveSession} style={{ ...S.btn("primary"), flex: 1, fontSize: 16 }}>
                FINISH & SAVE ({completedSetsCount}/{totalSetsCount} SETS)
              </button>
              <button onClick={() => { if (confirm("End session without saving?")) { setSessionActive(false); setSessionLog({}); } }}
                style={{ ...S.btn("ghost"), fontSize: 13 }}>CANCEL</button>
            </>
          ) : (
            <div style={{ width: "100%", textAlign: "center", padding: 24 }}>
              <div style={{ fontSize: 36, fontFamily: F.display, color: C.accentGreen, marginBottom: 8 }}>SESSION SAVED ✓</div>
              <div style={{ fontFamily: F.body, fontSize: 13, color: C.textMuted, marginBottom: 20 }}>
                {completedSetsCount} sets logged for {selectedClient.name} · {elapsedDisplay}
              </div>
              <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                <button onClick={() => { setSessionActive(false); setSessionLog({}); setSessionSaved(false); }}
                  style={{ ...S.btn("primary"), fontSize: 14 }}>NEW SESSION</button>
                <button onClick={() => setSelectedClient(null)}
                  style={{ ...S.btn("ghost"), fontSize: 14 }}>← BACK TO CLIENTS</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Program Preview (Pre-Session) ──
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <button onClick={() => setSelectedClient(null)} style={{ ...S.btn("ghost"), fontSize: 12, padding: "6px 14px", marginBottom: 12 }}>← BACK</button>
          <div style={S.sectionTitle}>TRAIN: {(selectedClient.name || "").toUpperCase()}</div>
          <div style={S.sectionSub}>{clientProgram.name.toUpperCase()} · {days.length} DAYS</div>
        </div>
        <button onClick={startSession} style={{ ...S.btn("primary"), fontSize: 16, padding: "12px 28px" }}>▶ START SESSION</button>
      </div>

      {/* Day tabs */}
      {days.length > 1 && (
        <div style={{ display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" }}>
          {days.map((d, di) => (
            <button key={di} onClick={() => setActiveDay(di)} style={{
              ...S.btn(activeDay === di ? "primary" : "ghost"),
              fontSize: 13, padding: "8px 16px",
            }}>{(d.name || `DAY ${di + 1}`).toUpperCase()}</button>
          ))}
        </div>
      )}

      {/* Warm-Up Preview */}
      {day && (day.warmup || day.warmUp) && (
        <div style={{ marginBottom: 20, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentOrange || "#FF8C00", letterSpacing: "0.15em", marginBottom: 10 }}>
            WARM-UP
          </div>
          {(Array.isArray(day.warmup || day.warmUp) ? (day.warmup || day.warmUp) : [day.warmup || day.warmUp]).map((item, wi) => (
            <div key={wi} style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${C.accentOrange || "#FF8C00"}33` }}>
              {typeof item === "string" ? item : (item.name || item.exercise || "Warm-up exercise")}{item.duration ? ` · ${item.duration}` : ""}{item.notes ? ` — ${item.notes}` : ""}
            </div>
          ))}
        </div>
      )}

      {/* Day Preview */}
      {day && day.type === "cardio" ? (
        <div style={{ ...S.card, padding: 20, marginBottom: 12, borderLeft: "3px solid " + C.accentGreen }}>
          <div style={{ fontSize: 20, fontFamily: F.display, color: C.accentGreen, letterSpacing: "0.1em", marginBottom: 16 }}>CARDIO SESSION</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            {day.cardio?.modality && (
              <div>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 4 }}>MODALITY</div>
                <div style={{ fontSize: 15, fontFamily: F.body, color: C.text }}>{day.cardio.modality}</div>
              </div>
            )}
            {day.cardio?.mode && (
              <div>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 4 }}>MODE</div>
                <div style={{ fontSize: 15, fontFamily: F.body, color: C.text }}>{day.cardio.mode}</div>
              </div>
            )}
            {day.cardio?.effort && (
              <div>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 4 }}>EFFORT</div>
                <div style={{ fontSize: 15, fontFamily: F.body, color: C.text }}>{day.cardio.effort}</div>
              </div>
            )}
            {day.cardio?.targetHR && (
              <div>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 4 }}>TARGET HR</div>
                <div style={{ fontSize: 15, fontFamily: F.body, color: C.text }}>{day.cardio.targetHR}</div>
              </div>
            )}
            {day.cardio?.time && (
              <div>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 4 }}>TIME</div>
                <div style={{ fontSize: 15, fontFamily: F.body, color: C.text }}>{day.cardio.time}</div>
              </div>
            )}
          </div>
          {day.cardio?.notes && (
            <div>
              <div style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 4 }}>NOTES</div>
              <div style={{ fontSize: 13, fontFamily: F.body, color: C.text, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{day.cardio.notes}</div>
            </div>
          )}
          {day.cardio?.intervals && (() => {
            const iv = day.cardio.intervals;
            const fmtT = (s) => s >= 60 ? `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}` : `${s}s`;
            const totalSec = (iv.workSec + iv.restSec) * iv.rounds;
            return (
              <div style={{ marginTop: 16, padding: 14, background: C.accentGreen+"0D", borderRadius: 10, border: `1px solid ${C.accentGreen}33` }}>
                <div style={{ fontSize: 10, fontFamily: F.body, color: C.accentGreen, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 10 }}>⏱ INTERVALS</div>
                <div style={{ display: "flex", gap: 20, flexWrap: "wrap", marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 10, color: C.textMuted, fontWeight: 700, letterSpacing: "0.1em" }}>RATIO</div>
                    <div style={{ fontSize: 18, fontFamily: "'Bebas Neue','Impact',sans-serif", color: C.accentGreen }}>{iv.ratio !== "custom" ? iv.ratio : "Custom"}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: C.textMuted, fontWeight: 700, letterSpacing: "0.1em" }}>WORK</div>
                    <div style={{ fontSize: 18, fontFamily: "'Bebas Neue','Impact',sans-serif", color: C.text }}>{fmtT(iv.workSec)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: C.textMuted, fontWeight: 700, letterSpacing: "0.1em" }}>REST</div>
                    <div style={{ fontSize: 18, fontFamily: "'Bebas Neue','Impact',sans-serif", color: C.text }}>{fmtT(iv.restSec)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: C.textMuted, fontWeight: 700, letterSpacing: "0.1em" }}>ROUNDS</div>
                    <div style={{ fontSize: 18, fontFamily: "'Bebas Neue','Impact',sans-serif", color: C.text }}>{iv.rounds}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: C.textMuted, fontWeight: 700, letterSpacing: "0.1em" }}>TOTAL</div>
                    <div style={{ fontSize: 18, fontFamily: "'Bebas Neue','Impact',sans-serif", color: C.accentGreen }}>{fmtT(totalSec)}</div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      ) : day && (day.blocks || []).map((block, bi) => (
        <div key={bi} style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontFamily: F.display, color: C.accent, letterSpacing: "0.15em", marginBottom: 8 }}>
            BLOCK {String.fromCharCode(65 + bi)}{block.label ? ` — ${block.label.toUpperCase()}` : ""}
          </div>
          {(block.exercises || []).map((ex, ei) => {
            const lastWeight = getLastWeight(ex.name);
            return (
              <div key={ei} style={{ ...S.card }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: C.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontFamily: F.display, color: C.textMuted }}>
                      {String.fromCharCode(65 + bi)}{ei + 1}
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontFamily: F.display }}>{(ex.name || "UNNAMED").toUpperCase()}</div>
                      <div style={{ fontSize: 11, fontFamily: F.body, color: C.textMuted, marginTop: 2 }}>
                        {Array.isArray(ex.sets) ? ex.sets.map(s => {
                          const parts = [`${s.reps || "?"}${s.weight ? " \u00d7 " + s.weight : ""}`];
                          if (s.tempo) parts.push("Tempo: " + s.tempo);
                          if (s.rpe) parts.push("RPE: " + s.rpe);
                          if (s.rir) parts.push("RIR: " + s.rir);
                          return parts.join(" \u00b7 ");
                        }).join(" | ") : `${ex.sets || 3} sets`}
                        {ex.tempo && <span style={{ color: C.accentBlue, marginLeft: 8 }}>Tempo: {ex.tempo}</span>}
                        {ex.rpe && <span style={{ color: C.accentOrange || "#FF8C00", marginLeft: 8 }}>RPE: {ex.rpe}</span>}
                        {lastWeight && <span style={{ color: C.accent, marginLeft: 8 }}>Last: {lastWeight} lbs</span>}
                      </div>
                    </div>
                  </div>
                  {ex.rest > 0 && <span style={{ fontSize: 10, fontFamily: F.body, color: C.textDim }}>⏱ {ex.rest}s rest</span>}
                </div>
                {ex.coachNotes && <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, marginTop: 8, paddingTop: 8, borderTop: `1px solid ${C.border}`, fontStyle: "italic" }}>{ex.coachNotes}</div>}
              </div>
            );
          })}
        </div>
      ))}

      {/* Cool-Down Preview */}
      {day && (day.cooldown || day.coolDown) && (() => {
        const cd = day.cooldown || day.coolDown;
        const cdObj = typeof cd === "object" && !Array.isArray(cd) ? cd : null;
        const cdExercises = cdObj?.exercises || (Array.isArray(cd) ? cd : [cd]);
        const breathing = cdObj?.breathing || null;
        return (
        <div style={{ marginBottom: 20, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentBlue, letterSpacing: "0.15em" }}>
              COOL-DOWN
            </div>
            {breathing && (
              <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted }}>
                Breathing: <span style={{ color: C.accent, fontFamily: F.display }}>{breathing.pattern || "4-4-4-4"}</span>
              </div>
            )}
          </div>
          {cdExercises.length > 0 && cdExercises.map((item, ci) => (
            <div key={ci} style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${C.accentBlue}33` }}>
              {typeof item === "string" ? item : (item.name || item.exercise || "Cool-down exercise")}{item.duration ? ` · ${item.duration}` : ""}{item.notes ? ` — ${item.notes}` : ""}
            </div>
          ))}
          {breathing?.notes && (
            <div style={{ fontSize: 12, fontFamily: F.body, color: C.accentBlue, marginTop: 8, fontStyle: "italic" }}>{breathing.notes}</div>
          )}
        </div>
        );
      })()}

      <div style={{ textAlign: "center", marginTop: 24 }}>
        <button onClick={startSession} style={{ ...S.btn("primary"), fontSize: 18, padding: "14px 36px" }}>
          ▶ START {(day?.name || `DAY ${activeDay + 1}`).toUpperCase()}
        </button>
      </div>
    </div>
  );
}

// --- Warmup Library -----------------------------------------------------------
function WarmupLibrary({ onSelectWarmup }) {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null or template object
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formExercises, setFormExercises] = useState([{ label: "1A", corrective: "", movementPrep: "" }]);
  const [formNotes, setFormNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "warmupTemplates"), snap => {
      setTemplates(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setLoading(false);
    });
    return unsub;
  }, []);

  const addRow = () => {
    const nextNum = Math.floor(formExercises.length / 2) + 1;
    const nextLetter = formExercises.length % 2 === 0 ? "A" : "B";
    setFormExercises([...formExercises, { label: nextNum + nextLetter, corrective: "", movementPrep: "" }]);
  };

  const removeRow = (idx) => {
    if (formExercises.length <= 1) return;
    setFormExercises(formExercises.filter((_, i) => i !== idx));
  };

  const updateRow = (idx, field, value) => {
    const updated = [...formExercises];
    updated[idx] = { ...updated[idx], [field]: value };
    setFormExercises(updated);
  };

  const startEdit = (tmpl) => {
    setEditing(tmpl);
    setFormName(tmpl.name);
    setFormExercises(tmpl.exercises && tmpl.exercises.length > 0 ? tmpl.exercises : [{ label: "1A", corrective: "", movementPrep: "" }]);
    setFormNotes(tmpl.notes || "");
    setShowForm(true);
  };

  const startNew = () => {
    setEditing(null);
    setFormName("");
    setFormExercises([{ label: "1A", corrective: "", movementPrep: "" }]);
    setFormNotes("");
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    const data = {
      name: formName.trim(),
      exercises: formExercises.filter(e => e.corrective || e.movementPrep),
      notes: formNotes.trim(),
      updatedAt: serverTimestamp(),
    };
    try {
      if (editing) {
        await updateDoc(doc(db, "warmupTemplates", editing.id), data);
      } else {
        data.createdAt = serverTimestamp();
        await addDoc(collection(db, "warmupTemplates"), data);
      }
      setShowForm(false);
      setEditing(null);
    } catch (err) {
      console.error("Save warmup error:", err);
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this warm-up template?")) return;
    try { await deleteDoc(doc(db, "warmupTemplates", id)); } catch (err) { console.error(err); }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div style={S.sectionTitle}>WARM-UP LIBRARY</div>
        <div style={S.sectionSub}>CREATE AND REUSE WARM-UP TEMPLATES ACROSS WORKOUTS</div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted }}>
          {templates.length} template{templates.length !== 1 ? "s" : ""} saved
        </div>
        <button onClick={startNew} style={{ ...S.btn("primary"), fontSize: 13 }}>+ NEW WARM-UP</button>
      </div>

      {/* Form for creating/editing */}
      {showForm && (
        <div style={{ ...S.card, marginBottom: 20, padding: 20, borderLeft: "3px solid " + C.accent }}>
          <div style={{ fontSize: 16, fontFamily: F.display, color: C.accent, marginBottom: 12, letterSpacing: "0.1em" }}>
            {editing ? "EDIT WARM-UP" : "NEW WARM-UP TEMPLATE"}
          </div>

          <div style={S.label}>TEMPLATE NAME</div>
          <input value={formName} onChange={e => setFormName(e.target.value)}
            placeholder="e.g. Standard Correctives, Lower Body Prep"
            style={{ ...S.input, marginBottom: 16 }} />

          <div style={S.label}>NOTES / INSTRUCTIONS</div>
          <textarea value={formNotes} onChange={e => setFormNotes(e.target.value)}
            placeholder="e.g. Always foam roll first! Aim for 1 minute of intentional movement..."
            rows={2} style={{ ...S.input, marginBottom: 16, resize: "vertical" }} />

          <div style={{ display: "grid", gridTemplateColumns: "50px 1fr 1fr 36px", gap: 8, marginBottom: 8 }}>
            <div style={{ ...S.label, marginBottom: 0 }}></div>
            <div style={{ ...S.label, marginBottom: 0 }}>CORRECTIVE</div>
            <div style={{ ...S.label, marginBottom: 0 }}>MOVEMENT PREP</div>
            <div></div>
          </div>
          {formExercises.map((ex, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "50px 1fr 1fr 36px", gap: 8, marginBottom: 6 }}>
              <input value={ex.label} onChange={e => updateRow(i, "label", e.target.value)}
                style={{ ...S.input, textAlign: "center", fontSize: 12, padding: "6px 4px" }} />
              <input value={ex.corrective} onChange={e => updateRow(i, "corrective", e.target.value)}
                placeholder="e.g. Banded Pelvic Tilts" style={{ ...S.input, fontSize: 12, padding: "6px 8px" }} />
              <input value={ex.movementPrep} onChange={e => updateRow(i, "movementPrep", e.target.value)}
                placeholder="e.g. Knee Hugs to Lunge" style={{ ...S.input, fontSize: 12, padding: "6px 8px" }} />
              <button onClick={() => removeRow(i)}
                style={{ ...S.btn("ghost"), fontSize: 14, padding: "4px 8px", color: C.accentRed }}>\u00d7</button>
            </div>
          ))}
          <button onClick={addRow} style={{ ...S.btn("ghost"), fontSize: 12, marginTop: 4 }}>+ ADD ROW</button>

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button onClick={handleSave} disabled={saving || !formName.trim()}
              style={{ ...S.btn("primary"), opacity: (saving || !formName.trim()) ? 0.5 : 1 }}>
              {saving ? "SAVING..." : editing ? "UPDATE" : "SAVE TEMPLATE"}
            </button>
            <button onClick={() => { setShowForm(false); setEditing(null); }}
              style={S.btn("ghost")}>CANCEL</button>
          </div>
        </div>
      )}

      {/* Template list */}
      {loading ? (
        <div style={{ ...S.card, textAlign: "center", padding: 40 }}>
          <div style={{ fontFamily: F.body, color: C.textMuted }}>Loading templates...</div>
        </div>
      ) : templates.length === 0 && !showForm ? (
        <div style={{ ...S.card, textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>\ud83c\udfcb\ufe0f</div>
          <div style={{ fontFamily: F.body, color: C.textMuted, fontSize: 13 }}>
            No warm-up templates yet. Create one to reuse across workouts.
          </div>
        </div>
      ) : (
        <div>
          {templates.map(tmpl => (
            <div key={tmpl.id} style={{ ...S.card, marginBottom: 8, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: 16, fontFamily: F.display, fontWeight: 700, letterSpacing: "0.05em" }}>
                    {(tmpl.name || "Untitled").toUpperCase()}
                  </div>
                  {tmpl.notes && (
                    <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, marginTop: 4, fontStyle: "italic" }}>
                      {tmpl.notes}
                    </div>
                  )}
                  {tmpl.exercises && tmpl.exercises.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      {tmpl.exercises.map((ex, i) => (
                        <div key={i} style={{ fontSize: 12, fontFamily: F.body, color: C.text, display: "flex", gap: 8, marginBottom: 2 }}>
                          <span style={{ color: C.accentBlue, minWidth: 24 }}>{ex.label}</span>
                          <span>{ex.corrective}</span>
                          {ex.movementPrep && <span style={{ color: C.textMuted }}>|</span>}
                          {ex.movementPrep && <span>{ex.movementPrep}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {onSelectWarmup && (
                    <button onClick={() => onSelectWarmup(tmpl)} style={{ ...S.btn("primary"), fontSize: 11, padding: "4px 10px" }}>USE</button>
                  )}
                  <button onClick={() => startEdit(tmpl)} style={{ ...S.btn("ghost"), fontSize: 11, padding: "4px 10px" }}>EDIT</button>
                  <button onClick={() => handleDelete(tmpl.id)} style={{ ...S.btn("ghost"), fontSize: 11, padding: "4px 10px", color: C.accentRed }}>DEL</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Import Tab ----------------------------------------------------------------
function ImportTab({ clients }) {
  const [importMode, setImportMode] = useState("text"); // text, pdf, link
  const [rawText, setRawText] = useState("");
  const [parsedData, setParsedData] = useState(null); // { days: [{ name, warmup, blocks, cooldown }] }
  const [parsedRows, setParsedRows] = useState([]); // flat rows for simple paste
  const [selectedClient, setSelectedClient] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [workoutDate, setWorkoutDate] = useState(new Date().toISOString().slice(0, 10));
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [saveAsProgram, setSaveAsProgram] = useState(false);
  const [programName, setProgramName] = useState("");
  const [assignToClient, setAssignToClient] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState([]); // [{name, text, dayData}]
  const [activeDay, setActiveDay] = useState(0);

  // ---- pdf.js loader ----
  const loadPdfJs = async () => {
    if (window.pdfjsLib) return window.pdfjsLib;
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error("Failed to load PDF library"));
      document.head.appendChild(script);
    });
  };

  // ---- Extract text from PDF with position data ----
  const extractPdfText = async (file) => {
    const pdfjsLib = await loadPdfJs();
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let allItems = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      // Keep position data for column detection
      for (const item of textContent.items) {
        if (item.str.trim()) {
          allItems.push({
            text: item.str.trim(),
            x: Math.round(item.transform[4]),
            y: Math.round(item.transform[5]),
            page: i,
          });
        }
      }
    }
    return allItems;
  };

  // ---- Build lines from positioned text items ----
  const buildLines = (items) => {
    if (!items.length) return "";
    // Sort by page, then y descending (top to bottom), then x ascending (left to right)
    items.sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
    const lines = [];
    let currentLine = [items[0]];
    for (let i = 1; i < items.length; i++) {
      const prev = currentLine[currentLine.length - 1];
      const curr = items[i];
      // Same line if y within 4px and same page
      if (curr.page === prev.page && Math.abs(curr.y - prev.y) < 4) {
        currentLine.push(curr);
      } else {
        // Sort by x and join with tab separators for wide gaps
        currentLine.sort((a, b) => a.x - b.x);
        let lineText = "";
        for (let j = 0; j < currentLine.length; j++) {
          if (j > 0) {
            const gap = currentLine[j].x - (currentLine[j-1].x + currentLine[j-1].text.length * 5);
            lineText += gap > 40 ? "\t" : " ";
          }
          lineText += currentLine[j].text;
        }
        lines.push(lineText);
        currentLine = [curr];
      }
    }
    // Don't forget last line
    if (currentLine.length) {
      currentLine.sort((a, b) => a.x - b.x);
      let lineText = "";
      for (let j = 0; j < currentLine.length; j++) {
        if (j > 0) {
          const gap = currentLine[j].x - (currentLine[j-1].x + currentLine[j-1].text.length * 5);
          lineText += gap > 40 ? "\t" : " ";
        }
        lineText += currentLine[j].text;
      }
      lines.push(lineText);
    }
    return lines.join("\n");
  };

  // ---- Craft Format Parser ----
  const parseCraftFormat = (text) => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    const day = { name: "", warmup: [], blocks: [], cooldown: [] };

    // Detect day title
    const dayTitleMatch = lines.find(l => /^day\s*\d+/i.test(l));
    if (dayTitleMatch) day.name = dayTitleMatch;

    let section = ""; // warmup, block, cooldown
    let currentBlock = null;
    let blockExNames = [];
    let blockExData = {};
    let currentField = "";

    const finalizeBlock = () => {
      if (currentBlock && blockExNames.length > 0) {
        currentBlock.exercises = blockExNames.map((name, idx) => ({
          name,
          setsReps: blockExData["setsreps"] ? blockExData["setsreps"][idx] || "" : "",
          tempo: blockExData["speed"] ? blockExData["speed"][idx] || "" : "",
          rpe: blockExData["rpe"] ? blockExData["rpe"][idx] || "" : "",
          rest: blockExData["rest"] ? blockExData["rest"][idx] || "" : "",
          weekNotes: {},
          ...Object.keys(blockExData).reduce((acc, key) => {
            if (key.startsWith("week")) {
              acc.weekNotes = acc.weekNotes || {};
              acc.weekNotes[key] = blockExData[key][idx] || "";
            }
            return acc;
          }, {}),
        }));
        day.blocks.push(currentBlock);
      }
      currentBlock = null;
      blockExNames = [];
      blockExData = {};
      currentField = "";
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineLower = line.toLowerCase();

      // Skip date headers and metadata
      if (/^date:/i.test(line)) continue;
      if (/^(mon|tue|wed|thu|fri|sat|sun)/i.test(line) && /\d{1,2}/.test(line)) continue;

      // Detect Warm Up section
      if (/^warm\s*up/i.test(line)) {
        section = "warmup";
        continue;
      }

      // Detect Cool Down section
      if (/^cool\s*down/i.test(line)) {
        finalizeBlock();
        section = "cooldown";
        continue;
      }

      // Detect Block headers
      const blockMatch = line.match(/^block\s+([A-Z])\s*:?\s*(.*)/i);
      if (blockMatch) {
        finalizeBlock();
        section = "block";
        currentBlock = { label: blockMatch[1].toUpperCase(), subtitle: blockMatch[2] || "", exercises: [] };
        continue;
      }

      // Inside warm-up section
      if (section === "warmup") {
        // Skip sub-headers like "Correctives", "Movement Prep"
        if (/^(correctives|movement prep|always|foam roll)/i.test(line)) {
          if (/always|foam roll/i.test(line)) day.warmup.push({ name: line, isNote: true });
          continue;
        }
        // Parse warm-up exercises: usually numbered (1A, 1B, 2A, etc.)
        const warmupMatch = line.match(/^(\d+[A-Z]?)\s+(.+)/i);
        if (warmupMatch) {
          // May have tab-separated columns (paired exercises)
          const parts = line.split("\t").map(p => p.trim()).filter(Boolean);
          for (const part of parts) {
            const m = part.match(/^(\d+[A-Z]?)\s+(.+)/i);
            if (m) day.warmup.push({ label: m[1], name: m[2] });
            else day.warmup.push({ name: part });
          }
        } else {
          const parts = line.split("\t").map(p => p.trim()).filter(Boolean);
          for (const part of parts) {
            if (part.length > 2) day.warmup.push({ name: part });
          }
        }
        continue;
      }

      // Inside a block
      if (section === "block" && currentBlock) {
        // Check for field labels
        if (/^exercise/i.test(lineLower)) {
          currentField = "exercise";
          // Rest of line after "Exercise" may contain exercise names (tab-separated)
          const afterLabel = line.replace(/^exercise\s*/i, "").trim();
          if (afterLabel) {
            blockExNames = afterLabel.split("\t").map(s => s.trim()).filter(Boolean);
            if (blockExNames.length <= 1 && afterLabel.includes("  ")) {
              blockExNames = afterLabel.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
            }
          }
          continue;
        }
        if (/^sets?\s*[\/&]\s*reps?/i.test(lineLower) || /^sets\/reps/i.test(lineLower)) {
          currentField = "setsreps";
          const afterLabel = line.replace(/^sets?\s*[\/&]\s*reps?\s*/i, "").trim();
          if (afterLabel) {
            blockExData["setsreps"] = afterLabel.split("\t").map(s => s.trim()).filter(Boolean);
            if (blockExData["setsreps"].length <= 1 && afterLabel.includes("  ")) {
              blockExData["setsreps"] = afterLabel.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
            }
          }
          continue;
        }
        if (/^speed/i.test(lineLower) || /^tempo/i.test(lineLower)) {
          currentField = "speed";
          const afterLabel = line.replace(/^(speed|tempo)\s*/i, "").trim();
          if (afterLabel) {
            blockExData["speed"] = afterLabel.split("\t").map(s => s.trim()).filter(Boolean);
            if (blockExData["speed"].length <= 1 && afterLabel.includes("  ")) {
              blockExData["speed"] = afterLabel.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
            }
          }
          continue;
        }
        if (/^rpe/i.test(lineLower)) {
          currentField = "rpe";
          const afterLabel = line.replace(/^rpe\s*/i, "").trim();
          if (afterLabel) {
            blockExData["rpe"] = afterLabel.split("\t").map(s => s.trim()).filter(Boolean);
            if (blockExData["rpe"].length <= 1 && afterLabel.includes("  ")) {
              blockExData["rpe"] = afterLabel.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
            }
          }
          continue;
        }
        if (/^rest/i.test(lineLower)) {
          currentField = "rest";
          const afterLabel = line.replace(/^rest\s*/i, "").trim();
          if (afterLabel) {
            blockExData["rest"] = afterLabel.split("\t").map(s => s.trim()).filter(Boolean);
            if (blockExData["rest"].length <= 1 && afterLabel.includes("  ")) {
              blockExData["rest"] = afterLabel.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
            }
          }
          continue;
        }
        // Week notes
        const weekMatch = line.match(/^week\s*(\d+)\s*(notes?|weights?)?\s*(.*)/i);
        if (weekMatch) {
          currentField = "week" + weekMatch[1];
          const afterLabel = weekMatch[3] ? weekMatch[3].trim() : "";
          if (afterLabel) {
            blockExData[currentField] = afterLabel.split("\t").map(s => s.trim()).filter(Boolean);
            if (blockExData[currentField].length <= 1 && afterLabel.includes("  ")) {
              blockExData[currentField] = afterLabel.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
            }
          }
          continue;
        }
        // Intent / Intensity line (metadata for the training section)
        if (/^(intent|intensity)/i.test(lineLower)) {
          if (!currentBlock.meta) currentBlock.meta = {};
          const metaParts = line.split("\t").map(s => s.trim()).filter(Boolean);
          for (const part of metaParts) {
            const kv = part.match(/^(intent|intensity|rpe|rest)\s*:?\s*(.*)/i);
            if (kv) currentBlock.meta[kv[1].toLowerCase()] = kv[2];
          }
          continue;
        }
      }

      // Inside cool-down section
      if (section === "cooldown") {
        if (/^breathwork/i.test(line)) {
          day.cooldown.push({ name: "Breathwork", isHeader: true });
          continue;
        }
        // Weekly breathwork tempos or other cooldown items
        const cdWeekMatch = line.match(/^week\s*(\d+)\s*(.*)/i);
        if (cdWeekMatch) {
          day.cooldown.push({ name: `Week ${cdWeekMatch[1]}: ${cdWeekMatch[2]}` });
          continue;
        }
        day.cooldown.push({ name: line });
      }
    }

    // Finalize any remaining block
    finalizeBlock();

    return day;
  };

  // ---- Split multi-day PDF into separate days ----
  const parseCraftMultiDay = (text) => {
    const dayRegex = /(?=Day\s+\d+\s*:)/gi;
    const sections = text.split(dayRegex).filter(s => s.trim().length > 50);
    const days = [];
    let programTitle = "";
    for (const section of sections) {
      const dayMatch = section.match(/^Day\s+(\d+)\s*:\s*(.+)/im);
      if (!dayMatch) {
        const titleMatch = section.match(/^(Cycle\s+\d+[^\n]*|[^\n]*Training[^\n]*)/im);
        if (titleMatch) programTitle = titleMatch[1].trim();
        continue;
      }
      const hasBlocks = /Block\s+[A-Z]/i.test(section);
      const hasWarmUp = /Warm\s*Up/i.test(section);
      if (hasBlocks || (hasWarmUp && section.length > 200)) {
        const dayData = parseCraftFormat(section);
        if (!dayData.name) dayData.name = "Day " + dayMatch[1] + ": " + dayMatch[2].trim();
        dayData.dayNumber = parseInt(dayMatch[1]);
        days.push(dayData);
      }
    }
    return { days, programTitle };
  };

  // ---- Simple text parser (existing) ----
  const parseSimpleText = (text) => {
    if (!text.trim()) return [];
    const lines = text.trim().split("\n").filter(l => l.trim());
    const rows = [];
    for (const line of lines) {
      let cells;
      if (line.includes("\t")) cells = line.split("\t").map(c => c.trim());
      else if (line.includes(",")) cells = line.split(",").map(c => c.trim());
      else if (line.includes("|")) cells = line.split("|").map(c => c.trim()).filter(Boolean);
      else cells = line.split(/\s{2,}/).map(c => c.trim());
      if (cells.length >= 2) {
        const row = { exercise: cells[0] || "" };
        for (let i = 1; i < cells.length; i++) {
          const val = cells[i].toLowerCase();
          if (val.match(/^\d+\s*x\s*\d+/) || val.match(/^\d+\s*sets?$/i)) row.sets = cells[i];
          else if (val.match(/^\d+\s*reps?$/i) || val.match(/^\d+-\d+$/)) row.reps = cells[i];
          else if (val.match(/^\d+(\.\d+)?\s*(lbs?|kgs?|#)?$/i)) row.weight = cells[i];
          else if (val.match(/^\d{4}$/)) row.tempo = cells[i];
          else if (val.match(/^(rpe)?\s*\d+(\.\d+)?$/i) && parseFloat(val.replace(/rpe/i, "")) <= 10) row.rpe = cells[i].replace(/rpe/i, "").trim();
          else if (!row.notes) row.notes = cells[i];
          else row.notes = (row.notes || "") + " " + cells[i];
        }
        rows.push(row);
      } else if (cells.length === 1 && cells[0]) {
        rows.push({ exercise: cells[0] });
      }
    }
    return rows;
  };

  // ---- Detect format and parse ----
  const detectAndParse = (text) => {
    const hasBlockMarkers = /block\s+[A-Z]/im.test(text);
    const hasWarmUp = /warm\s*up/im.test(text);
    const hasDayTitle = /day\s*\d+\s*:/im.test(text);
    const isCraftFormat = hasBlockMarkers && (hasWarmUp || hasDayTitle);

    if (isCraftFormat) {
      const dayHeaders = text.match(/Day\s+\d+\s*:/gi) || [];
      const uniqueDays = new Set(dayHeaders.map(h => h.match(/\d+/)[0]));
      if (uniqueDays.size > 1) {
        const { days, programTitle } = parseCraftMultiDay(text);
        return { type: "craft-multi", days, programTitle };
      } else {
        const dayData = parseCraftFormat(text);
        return { type: "craft", dayData };
      }
    } else {
      const rows = parseSimpleText(text);
      return { type: "simple", rows };
    }
  };

  // ---- Handle PDF file upload ----
  const handlePdfUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setPdfLoading(true);
    setImportResult(null);

    try {
      const newFiles = [];
      for (const file of files) {
        const items = await extractPdfText(file);
        const text = buildLines(items);
        const result = detectAndParse(text);
        if (result.type === "craft-multi" && result.days && result.days.length > 0) {
          if (result.programTitle) { setProgramName(result.programTitle); setWorkoutName(result.programTitle); }
          for (const day of result.days) {
            newFiles.push({ name: day.name || "Day " + (day.dayNumber || ""), text: "", type: "craft", dayData: day });
          }
        } else {
          newFiles.push({ name: file.name, text, ...result });
        }
      }
      setUploadedFiles(prev => [...prev, ...newFiles]);
      setActiveDay(uploadedFiles.length);
      if (newFiles.length === 1 && newFiles[0].type === "craft" && newFiles[0].dayData) {
        setWorkoutName(newFiles[0].dayData.name || "Imported Workout");
      }
      if (newFiles.length > 1) { setSaveAsProgram(true); }
    } catch (err) {
      console.error("PDF parse error:", err);
      setImportResult({ success: false, error: "Failed to parse PDF: " + err.message });
    }
    setPdfLoading(false);
    // Reset file input
    e.target.value = "";
  };

  // ---- Handle link fetch ----
  const handleLinkFetch = async () => {
    if (!linkUrl.trim()) return;
    setLinkLoading(true);
    setLinkError("");
    setImportResult(null);

    try {
      // Try fetching via a CORS proxy or directly
      // Craft pages are JS apps, so we need a proxy that can render JS
      // For now, try fetching and see if we get useful text
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(linkUrl)}`;
      const resp = await fetch(proxyUrl);
      if (!resp.ok) throw new Error("Could not fetch URL (status " + resp.status + ")");
      const html = await resp.text();

      // Try to extract text content from HTML
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");
      const textContent = doc.body ? doc.body.innerText : "";

      if (textContent.length < 50) {
        setLinkError("This link requires JavaScript to load. Please export it as a PDF from Craft and upload that instead.");
        setLinkLoading(false);
        return;
      }

      const result = detectAndParse(textContent);
      setUploadedFiles(prev => [...prev, {
        name: linkUrl.split("/").pop() || "Link Import",
        text: textContent,
        ...result,
      }]);
      setActiveDay(uploadedFiles.length);
    } catch (err) {
      console.error("Link fetch error:", err);
      setLinkError("Could not load this link. Craft pages need JavaScript to render. Try exporting as PDF from Craft and uploading it instead.");
    }
    setLinkLoading(false);
  };

  // ---- Parse text input ----
  useEffect(() => {
    if (importMode === "text" && rawText.trim()) {
      const result = detectAndParse(rawText);
      if (result.type === "craft") {
        setParsedData(result.dayData);
        setParsedRows([]);
      } else {
        setParsedData(null);
        setParsedRows(result.rows || []);
      }
    } else if (importMode === "text") {
      setParsedData(null);
      setParsedRows([]);
    }
  }, [rawText]);

  // ---- Convert parsed data to Firestore format ----
  const buildExercisesFromCraft = (dayData) => {
    const exercises = [];
    // Add warm-up exercises
    for (const w of (dayData.warmup || [])) {
      if (w.isNote) continue;
      exercises.push({
        name: (w.label ? w.label + " " : "") + w.name,
        sets: [{ reps: "", weight: "", completed: true }],
        notes: "Warm-up",
        section: "warmup",
      });
    }
    // Add block exercises
    for (const block of (dayData.blocks || [])) {
      for (const ex of (block.exercises || [])) {
        const setsReps = ex.setsReps || "";
        const setsMatch = setsReps.match(/(\d+)\s*sets?\s*x\s*(.+)/i);
        const numSets = setsMatch ? parseInt(setsMatch[1]) : 3;
        const repsStr = setsMatch ? setsMatch[2].trim() : setsReps;
        // Parse rep scheme (could be "5/7/5/7/5" for alternating reps)
        const repParts = repsStr.split("/").map(r => r.replace(/\D/g, "").trim());

        const setsArr = Array.from({ length: numSets }, (_, idx) => ({
          reps: repParts[idx] || repParts[0] || "",
          weight: "",
          completed: true,
          tempo: ex.tempo || "",
          rpe: ex.rpe || "",
        }));

        // Apply weekly weight notes if available
        const weekNotes = ex.weekNotes || {};
        const firstWeek = weekNotes["week1"] || "";
        if (firstWeek) {
          const weights = firstWeek.split("/").map(w => w.trim());
          for (let s = 0; s < setsArr.length; s++) {
            if (weights[s]) setsArr[s].weight = weights[s];
          }
        }

        exercises.push({
          name: ex.name,
          sets: setsArr,
          notes: "",
          block: block.label,
          tempo: ex.tempo || "",
          rpe: ex.rpe || "",
          rest: ex.rest || block.meta?.rest || "",
        });
      }
    }
    return exercises;
  };

  const buildProgramFromCraft = (days) => {
    return days.map(d => {
      const dayData = d.dayData || d;
      const blocks = (dayData.blocks || []).map(block => ({
        label: "Block " + block.label,
        exercises: (block.exercises || []).map(ex => {
          const setsReps = ex.setsReps || "";
          const setsMatch = setsReps.match(/(\d+)\s*sets?\s*x\s*(.+)/i);
          const numSets = setsMatch ? parseInt(setsMatch[1]) : 3;
          const repsStr = setsMatch ? setsMatch[2].trim() : setsReps;
          const repParts = repsStr.split("/").map(r => r.replace(/\D/g, "").trim());

          return {
            name: ex.name,
            sets: Array.from({ length: numSets }, (_, idx) => ({
              reps: repParts[idx] || repParts[0] || "",
              weight: "",
              tempo: ex.tempo || "",
              rpe: ex.rpe || "",
            })),
            rest: parseInt(ex.rest) || 60,
            coachNotes: Object.entries(ex.weekNotes || {}).map(([k, v]) => `${k}: ${v}`).join(", "),
          };
        }),
      }));

      // Add warm-up and cooldown
      const warmup = (dayData.warmup || []).filter(w => !w.isNote).map(w => ({
        name: (w.label ? w.label + " " : "") + w.name,
        sets: [{ reps: "", weight: "" }],
        rest: 0,
        coachNotes: "Warm-up",
      }));

      const cooldown = (dayData.cooldown || []).filter(c => !c.isHeader).map(c => ({
        name: c.name,
        sets: [{ reps: "", weight: "" }],
        rest: 0,
        coachNotes: "Cool-down",
      }));

      const dayResult = {
        name: dayData.name || "Day",
        blocks,
      };
      if (warmup.length > 0) dayResult.warmup = warmup;
      if (cooldown.length > 0) dayResult.cooldown = cooldown;
      return dayResult;
    });
  };

  // ---- Handle import ----
  const handleImport = async () => {
    if (!selectedClient) return;
    setImporting(true);
    setImportResult(null);

    try {
      // Determine what we're importing
      const isCraft = uploadedFiles.length > 0 && uploadedFiles.some(f => f.type === "craft");
      const isSimplePaste = importMode === "text" && parsedRows.length > 0;
      const isCraftPaste = importMode === "text" && parsedData;

      if (isCraft || isCraftPaste) {
        // Import structured Craft data
        const sources = isCraft ? uploadedFiles.filter(f => f.type === "craft") : [{ dayData: parsedData, name: "Pasted" }];
        let totalExercises = 0;

        for (const source of sources) {
          const dayData = source.dayData;
          const exercises = buildExercisesFromCraft(dayData);
          totalExercises += exercises.length;

          const logDoc = {
            userId: selectedClient,
            workoutName: dayData.name || workoutName || "Imported Workout",
            exercises,
            completedAt: new Date(workoutDate + "T12:00:00"),
            importedAt: serverTimestamp(),
            duration: 0,
            loggedBy: "coach-import",
            source: "craft-import",
          };
          const cleanLog = JSON.parse(JSON.stringify(logDoc));
          cleanLog.importedAt = serverTimestamp();
          await addDoc(collection(db, "workoutLogs"), cleanLog);
        }

        // Save as program template if requested
        if (saveAsProgram && programName) {
          const programDays = buildProgramFromCraft(sources);
          const programDoc = {
            name: programName,
            days: programDays,
            createdAt: serverTimestamp(),
            source: "craft-import",
          };
          if (assignToClient) programDoc.assignedClientId = assignToClient;
          // Strip undefined values (Firestore rejects them at any depth)
          const cleanDoc = JSON.parse(JSON.stringify(programDoc));
          cleanDoc.createdAt = serverTimestamp();
          await addDoc(collection(db, "programs"), cleanDoc);
        }

        setImportResult({ success: true, count: totalExercises, days: sources.length });

      } else if (isSimplePaste) {
        // Simple row import (existing logic)
        const exercises = parsedRows.map(r => {
          const setsCount = parseInt(r.sets) || 3;
          const reps = r.reps ? r.reps.replace(/\D/g, "") : "";
          const weight = r.weight ? r.weight.replace(/[^\d.]/g, "") : "";
          return {
            name: r.exercise,
            sets: Array.from({ length: setsCount }, () => ({
              reps: reps || "", weight: weight || "", completed: true,
              tempo: r.tempo || "", rpe: r.rpe || "",
            })),
            notes: r.notes || "",
          };
        });

        const logDoc = {
          userId: selectedClient,
          workoutName: workoutName || "Imported Workout",
          exercises,
          completedAt: new Date(workoutDate + "T12:00:00"),
          importedAt: serverTimestamp(),
          duration: 0,
          loggedBy: "coach-import",
          source: "spreadsheet-import",
        };
        await addDoc(collection(db, "workoutLogs"), logDoc);

        if (saveAsProgram && programName) {
          const blocks = [{ label: "Main", exercises: parsedRows.map(r => ({
            name: r.exercise,
            sets: Array.from({ length: parseInt(r.sets) || 3 }, () => ({
              reps: r.reps ? r.reps.replace(/\D/g, "") : "",
              weight: r.weight ? r.weight.replace(/[^\d.]/g, "") : "",
              tempo: r.tempo || "", rpe: r.rpe || "",
            })),
            rest: 60,
            coachNotes: r.notes || "",
          }))}];

          const programDoc = {
            name: programName,
            days: [{ name: workoutName || "Day 1", blocks }],
            createdAt: serverTimestamp(),
            source: "spreadsheet-import",
          };
          if (assignToClient) programDoc.assignedClientId = assignToClient;
          await addDoc(collection(db, "programs"), programDoc);
        }

        setImportResult({ success: true, count: parsedRows.length });
      } else {
        setImportResult({ success: false, error: "No data to import. Upload a PDF or paste workout data." });
      }
    } catch (err) {
      console.error("Import error:", err);
      setImportResult({ success: false, error: err.message });
    }
    setImporting(false);
  };

  // ---- Update helpers for editable preview ----
  const updateUploadedDay = (fileIdx, path, value) => {
    setUploadedFiles(prev => {
      const updated = [...prev];
      const file = { ...updated[fileIdx], dayData: JSON.parse(JSON.stringify(updated[fileIdx].dayData)) };
      // path like "blocks.0.exercises.1.name" or "warmup.2.name"
      const parts = path.split(".");
      let obj = file.dayData;
      for (let i = 0; i < parts.length - 1; i++) {
        obj = obj[isNaN(parts[i]) ? parts[i] : parseInt(parts[i])];
      }
      obj[parts[parts.length - 1]] = value;
      updated[fileIdx] = file;
      return updated;
    });
  };

  const updateParsedData = (path, value) => {
    setParsedData(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      const parts = path.split(".");
      let obj = updated;
      for (let i = 0; i < parts.length - 1; i++) {
        obj = obj[isNaN(parts[i]) ? parts[i] : parseInt(parts[i])];
      }
      obj[parts[parts.length - 1]] = value;
      return updated;
    });
  };

  const addExerciseToBlock = (fileIdx, blockIdx) => {
    if (fileIdx !== null) {
      setUploadedFiles(prev => {
        const updated = [...prev];
        const file = { ...updated[fileIdx], dayData: JSON.parse(JSON.stringify(updated[fileIdx].dayData)) };
        file.dayData.blocks[blockIdx].exercises.push({ name: "", setsReps: "", tempo: "", rpe: "", rest: "" });
        updated[fileIdx] = file;
        return updated;
      });
    } else {
      setParsedData(prev => {
        const updated = JSON.parse(JSON.stringify(prev));
        updated.blocks[blockIdx].exercises.push({ name: "", setsReps: "", tempo: "", rpe: "", rest: "" });
        return updated;
      });
    }
  };

  const removeExerciseFromBlock = (fileIdx, blockIdx, exIdx) => {
    if (fileIdx !== null) {
      setUploadedFiles(prev => {
        const updated = [...prev];
        const file = { ...updated[fileIdx], dayData: JSON.parse(JSON.stringify(updated[fileIdx].dayData)) };
        file.dayData.blocks[blockIdx].exercises.splice(exIdx, 1);
        updated[fileIdx] = file;
        return updated;
      });
    } else {
      setParsedData(prev => {
        const updated = JSON.parse(JSON.stringify(prev));
        updated.blocks[blockIdx].exercises.splice(exIdx, 1);
        return updated;
      });
    }
  };

  // ---- Determine what we can preview ----
  const currentFile = uploadedFiles[activeDay];
  const hasCraftPreview = currentFile?.type === "craft" && currentFile?.dayData;
  const hasSimplePaste = parsedRows.length > 0;
  const hasCraftPaste = parsedData != null;
  const totalExCount = uploadedFiles.reduce((sum, f) => {
    if (f.type === "craft" && f.dayData) {
      return sum + (f.dayData.blocks || []).reduce((s, b) => s + (b.exercises || []).length, 0) + (f.dayData.warmup || []).filter(w => !w.isNote).length;
    }
    return sum + (f.rows || []).length;
  }, 0) + (hasSimplePaste ? parsedRows.length : 0) + (hasCraftPaste ? (parsedData.blocks || []).reduce((s, b) => s + (b.exercises || []).length, 0) : 0);

  // ---- Mode tab style ----
  const modeTabStyle = (active) => ({
    padding: "10px 20px",
    fontSize: 13,
    fontFamily: F.display,
    letterSpacing: "0.1em",
    background: active ? C.accent + "20" : "transparent",
    color: active ? C.accent : C.textMuted,
    border: `1px solid ${active ? C.accent + "40" : C.border}`,
    borderRadius: 6,
    cursor: "pointer",
    transition: "all 0.2s",
  });

  // ---- Render editable block preview ----
  const renderBlockPreview = (dayData, fileIdx = null) => {
    const updField = (path, val) => {
      if (fileIdx !== null) updateUploadedDay(fileIdx, path, val);
      else updateParsedData(path, val);
    };
    return (
    <div>
      {dayData.name && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <input value={dayData.name} onChange={e => updField("name", e.target.value)}
            style={{ fontSize: 16, fontFamily: F.display, color: C.accent, background: "transparent", border: `1px solid transparent`, borderRadius: 6, padding: "4px 8px", letterSpacing: "0.05em", outline: "none", width: "100%" }}
            onFocus={e => e.target.style.borderColor = C.accent + "44"}
            onBlur={e => e.target.style.borderColor = "transparent"} />
        </div>
      )}

      {/* Warm-up */}
      {dayData.warmup && dayData.warmup.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentGreen, letterSpacing: "0.1em", marginBottom: 6 }}>WARM-UP</div>
          {dayData.warmup.map((w, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 0" }}>
              {w.label && <span style={{ color: C.accentBlue, fontSize: 12, minWidth: 24 }}>{w.label}</span>}
              <input value={w.name || ""} onChange={e => updField(`warmup.${i}.name`, e.target.value)}
                style={{ flex: 1, fontSize: 12, fontFamily: F.body, color: w.isNote ? C.textDim : C.text, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "3px 6px", outline: "none", fontStyle: w.isNote ? "italic" : "normal" }}
                onFocus={e => e.target.style.borderColor = C.border}
                onBlur={e => e.target.style.borderColor = "transparent"} />
            </div>
          ))}
        </div>
      )}

      {/* Blocks */}
      {(dayData.blocks || []).map((block, bi) => (
        <div key={bi} style={{ marginBottom: 16, padding: 12, background: C.surface, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 14, fontFamily: F.display, color: C.accentBlue, letterSpacing: "0.1em", marginBottom: 8 }}>
            BLOCK {block.label}
          </div>
          {(block.exercises || []).map((ex, ei) => (
            <div key={ei} style={{ ...S.card, marginBottom: 6, padding: "8px 10px", borderLeft: `2px solid ${C.accent}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 12, fontFamily: F.display, color: C.accentBlue, minWidth: 24 }}>{block.label}{ei + 1}</span>
                <input value={ex.name || ""} onChange={e => updField(`blocks.${bi}.exercises.${ei}.name`, e.target.value)}
                  style={{ flex: 1, fontSize: 13, fontFamily: F.display, fontWeight: 700, color: C.text, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "3px 6px", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.accent + "44"}
                  onBlur={e => e.target.style.borderColor = "transparent"} />
                <button onClick={() => removeExerciseFromBlock(fileIdx, bi, ei)}
                  style={{ background: "transparent", border: "none", color: C.accentRed, cursor: "pointer", fontSize: 14, padding: "2px 6px", opacity: 0.6 }}>{"\u00d7"}</button>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                <input value={ex.setsReps || ""} onChange={e => updField(`blocks.${bi}.exercises.${ei}.setsReps`, e.target.value)}
                  placeholder="Sets/Reps" style={{ width: 100, fontSize: 11, fontFamily: F.body, color: C.textMuted, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "2px 5px", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.border} onBlur={e => e.target.style.borderColor = "transparent"} />
                <input value={ex.tempo || ""} onChange={e => updField(`blocks.${bi}.exercises.${ei}.tempo`, e.target.value)}
                  placeholder="Tempo" style={{ width: 70, fontSize: 11, fontFamily: F.body, color: C.accentBlue, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "2px 5px", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.border} onBlur={e => e.target.style.borderColor = "transparent"} />
                <input value={ex.rpe || ""} onChange={e => updField(`blocks.${bi}.exercises.${ei}.rpe`, e.target.value)}
                  placeholder="RPE" style={{ width: 50, fontSize: 11, fontFamily: F.body, color: C.accentOrange, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "2px 5px", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.border} onBlur={e => e.target.style.borderColor = "transparent"} />
                <input value={ex.rest || ""} onChange={e => updField(`blocks.${bi}.exercises.${ei}.rest`, e.target.value)}
                  placeholder="Rest" style={{ width: 60, fontSize: 11, fontFamily: F.body, color: C.textDim, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "2px 5px", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = C.border} onBlur={e => e.target.style.borderColor = "transparent"} />
              </div>
            </div>
          ))}
          <button onClick={() => addExerciseToBlock(fileIdx, bi)}
            style={{ ...S.btn("ghost"), fontSize: 11, padding: "4px 10px", marginTop: 4 }}>+ ADD EXERCISE</button>
        </div>
      ))}

      {/* Cool-down */}
      {dayData.cooldown && dayData.cooldown.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentGreen, letterSpacing: "0.1em", marginBottom: 6 }}>COOL-DOWN</div>
          {dayData.cooldown.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 0" }}>
              <input value={c.name || ""} onChange={e => updField(`cooldown.${i}.name`, e.target.value)}
                style={{ flex: 1, fontSize: 12, fontFamily: F.body, color: c.isHeader ? C.accentBlue : C.text, fontWeight: c.isHeader ? 700 : 400, background: "transparent", border: `1px solid transparent`, borderRadius: 4, padding: "3px 6px", outline: "none" }}
                onFocus={e => e.target.style.borderColor = C.border}
                onBlur={e => e.target.style.borderColor = "transparent"} />
            </div>
          ))}
        </div>
      )}
    </div>
    );
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div style={S.sectionTitle}>IMPORT WORKOUTS</div>
        <div style={S.sectionSub}>IMPORT FROM PDF, LINK, OR PASTE · MULTI-DAY PDFS AUTO-SPLIT</div>
      </div>

      {/* Import mode tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button onClick={() => setImportMode("text")} style={modeTabStyle(importMode === "text")}>PASTE TEXT</button>
        <button onClick={() => setImportMode("pdf")} style={modeTabStyle(importMode === "pdf")}>UPLOAD PDF</button>
        <button onClick={() => setImportMode("link")} style={modeTabStyle(importMode === "link")}>FROM LINK</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Left column - Input */}
        <div>
          <div style={S.label}>CLIENT</div>
          <select value={selectedClient} onChange={e => setSelectedClient(e.target.value)}
            style={{ ...S.input, marginBottom: 12 }}>
            <option value="">Select a client...</option>
            {clients.map(c => <option key={c.id} value={c.userId || c.id}>{c.name || c.email}</option>)}
          </select>

          <div style={S.label}>WORKOUT NAME</div>
          <input value={workoutName} onChange={e => setWorkoutName(e.target.value)}
            placeholder="e.g. Upper Body A, Week 1 Day 1"
            style={{ ...S.input, marginBottom: 12 }} />

          <div style={S.label}>WORKOUT DATE</div>
          <input type="date" value={workoutDate} onChange={e => setWorkoutDate(e.target.value)}
            style={{ ...S.input, marginBottom: 12 }} />

          {/* Text paste mode */}
          {importMode === "text" && (
            <div>
              <div style={S.label}>PASTE WORKOUT DATA</div>
              <textarea
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                placeholder={"Bench Press\t3\t10\t185\t3010\t7\nIncline DB Press\t3\t12\t60\t\t8\n\nOr paste Craft-formatted workout text with Block A, Block B, etc."}
                rows={12}
                style={{ ...S.input, fontFamily: "monospace", fontSize: 12, lineHeight: 1.5, resize: "vertical", minHeight: 200 }}
              />
              {rawText && (
                <div style={{ marginTop: 6, fontSize: 11, fontFamily: F.body, color: C.accentBlue }}>
                  {parsedData ? "Craft format detected - structured import" : `${parsedRows.length} exercises detected`}
                </div>
              )}
            </div>
          )}

          {/* PDF upload mode */}
          {importMode === "pdf" && (
            <div>
              <div style={{ ...S.card, padding: 24, textAlign: "center", borderStyle: "dashed", borderColor: C.accent + "40", cursor: "pointer", position: "relative" }}>
                <input
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={handlePdfUpload}
                  style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
                />
                {pdfLoading ? (
                  <div>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>&#9881;</div>
                    <div style={{ fontSize: 14, fontFamily: F.display, color: C.accent }}>PARSING PDF...</div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>&#128196;</div>
                    <div style={{ fontSize: 14, fontFamily: F.display, color: C.accent, letterSpacing: "0.1em" }}>DROP PDF HERE OR CLICK TO UPLOAD</div>
                    <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, marginTop: 6 }}>Upload one or more Craft-exported PDFs (one per training day)</div>
                  </div>
                )}
              </div>

              {/* Uploaded files list */}
              {uploadedFiles.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={S.label}>UPLOADED FILES ({uploadedFiles.length})</div>
                  {uploadedFiles.map((f, i) => (
                    <div key={i} onClick={() => setActiveDay(i)}
                      style={{
                        padding: "8px 12px", marginBottom: 4, borderRadius: 6, cursor: "pointer",
                        background: activeDay === i ? C.accent + "15" : C.surface,
                        border: `1px solid ${activeDay === i ? C.accent + "40" : C.border}`,
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                      }}>
                      <span style={{ fontSize: 13, fontFamily: F.body, color: activeDay === i ? C.accent : C.text }}>
                        {f.dayData?.name || f.name}
                      </span>
                      <span style={{ fontSize: 11, fontFamily: F.body, color: C.textDim }}>
                        {f.type === "craft" ? `${(f.dayData?.blocks || []).reduce((s, b) => s + b.exercises.length, 0)} exercises` : `${(f.rows || []).length} rows`}
                      </span>
                    </div>
                  ))}
                  <button onClick={() => { setUploadedFiles([]); setActiveDay(0); }}
                    style={{ ...S.btn("ghost"), fontSize: 11, marginTop: 6 }}>CLEAR ALL</button>
                </div>
              )}
            </div>
          )}

          {/* Link mode */}
          {importMode === "link" && (
            <div>
              <div style={S.label}>CRAFT SHARE LINK</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <input value={linkUrl} onChange={e => { setLinkUrl(e.target.value); setLinkError(""); }}
                  placeholder="https://teams-eat-fbr.craft.me/..."
                  style={{ ...S.input, flex: 1 }} />
                <button onClick={handleLinkFetch} disabled={linkLoading || !linkUrl.trim()}
                  style={{ ...S.btn("primary"), opacity: (linkLoading || !linkUrl.trim()) ? 0.5 : 1 }}>
                  {linkLoading ? "..." : "FETCH"}
                </button>
              </div>
              {linkError && (
                <div style={{ padding: 12, background: C.accentOrange + "15", border: `1px solid ${C.accentOrange}33`, borderRadius: 6, marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontFamily: F.body, color: C.accentOrange }}>{linkError}</div>
                </div>
              )}
              <div style={{ ...S.card, padding: 16, borderLeft: `3px solid ${C.accentBlue}` }}>
                <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, lineHeight: 1.6 }}>
                  <strong style={{ color: C.text }}>Note:</strong> Craft pages use JavaScript and may not load directly.
                  If the link doesn't work, export your workout as a PDF from Craft and use the PDF upload instead.
                  <br /><br />
                  <strong style={{ color: C.text }}>To export from Craft:</strong> Open the page in Craft, tap the share icon, select "Export as PDF"
                </div>
              </div>
            </div>
          )}

          {/* Save as program option */}
          <div style={{ marginTop: 16, padding: 14, background: C.surface, borderRadius: 8, border: `1px solid ${C.border}` }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: F.body, fontSize: 13, color: C.text }}>
              <input type="checkbox" checked={saveAsProgram} onChange={e => setSaveAsProgram(e.target.checked)}
                style={{ accentColor: C.accent }} />
              Also save as a reusable program template
            </label>
            {(uploadedFiles.some(f => f.type === "craft" && f.dayData && f.dayData.warmup && f.dayData.warmup.length > 0) || (parsedData && parsedData.warmup && parsedData.warmup.length > 0)) && (
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: F.body, fontSize: 13, color: C.text, marginTop: 8 }}>
                <input type="checkbox" id="saveWarmup" style={{ accentColor: C.accentGreen }}
                  onChange={async (e) => {
                    if (e.target.checked) {
                      const sources = uploadedFiles.filter(f => f.type === "craft" && f.dayData?.warmup?.length > 0);
                      const src = sources[0]?.dayData || parsedData;
                      if (src && src.warmup) {
                        const exercises = src.warmup.filter(w => !w.isNote).map(w => ({
                          label: w.label || "", corrective: w.name || "", movementPrep: "",
                        }));
                        const name = prompt("Warm-up template name:", "Imported Warm-Up");
                        if (name) {
                          try {
                            await addDoc(collection(db, "warmupTemplates"), {
                              name, exercises, notes: src.warmup.find(w => w.isNote)?.name || "",
                              createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
                            });
                            alert("Warm-up saved as template!");
                          } catch (err) { alert("Error saving: " + err.message); }
                        }
                        e.target.checked = false;
                      }
                    }
                  }} />
                Save detected warm-up as a reusable template
              </label>
            )}
            {saveAsProgram && (
              <div style={{ marginTop: 10 }}>
                <input value={programName} onChange={e => setProgramName(e.target.value)}
                  placeholder="Program name (e.g. Upper Body Hypertrophy)"
                  style={{ ...S.input, marginBottom: 8 }} />
                <div style={S.label}>ASSIGN TO CLIENT (OPTIONAL)</div>
                <select value={assignToClient} onChange={e => setAssignToClient(e.target.value)}
                  style={S.input}>
                  <option value="">Don't assign yet</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name || c.email}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Right column - Preview */}
        <div>
          <div style={{ fontSize: 14, fontFamily: F.display, letterSpacing: "0.1em", marginBottom: 12, color: C.accent }}>
            PREVIEW {totalExCount > 0 && `(${totalExCount} EXERCISES)`}
          </div>

          {/* Craft format preview from PDF/text */}
          {hasCraftPreview && renderBlockPreview(currentFile.dayData, activeDay)}
          {hasCraftPaste && renderBlockPreview(parsedData)}

          {/* Simple row preview */}
          {hasSimplePaste && !hasCraftPaste && (
            <div>
              {parsedRows.map((row, i) => (
                <div key={i} style={{ ...S.card, marginBottom: 6, padding: "10px 14px" }}>
                  <div style={{ fontSize: 15, fontFamily: F.display, fontWeight: 700 }}>{(row.exercise || "UNNAMED").toUpperCase()}</div>
                  <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, marginTop: 3, display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {row.sets && <span>{row.sets} sets</span>}
                    {row.reps && <span>{row.reps} reps</span>}
                    {row.weight && <span>{row.weight} lbs</span>}
                    {row.tempo && <span style={{ color: C.accentBlue }}>Tempo: {row.tempo}</span>}
                    {row.rpe && <span style={{ color: C.accentOrange }}>RPE: {row.rpe}</span>}
                  </div>
                  {row.notes && <div style={{ fontSize: 11, fontFamily: F.body, color: C.textDim, marginTop: 3, fontStyle: "italic" }}>{row.notes}</div>}
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!hasCraftPreview && !hasCraftPaste && !hasSimplePaste && uploadedFiles.length === 0 && (
            <div style={{ ...S.card, textAlign: "center", padding: "40px 20px" }}>
              <div style={{ fontFamily: F.body, color: C.textMuted, fontSize: 13 }}>
                {importMode === "pdf" ? "Upload a PDF to see preview" : importMode === "link" ? "Fetch a link to see preview" : "Paste data on the left to see preview"}
              </div>
            </div>
          )}

          {/* Raw text from PDF/link (collapsible) */}
          {currentFile && currentFile.text && (
            <details style={{ marginTop: 12 }}>
              <summary style={{ fontSize: 12, fontFamily: F.body, color: C.textDim, cursor: "pointer" }}>View extracted text</summary>
              <pre style={{ fontSize: 10, fontFamily: "monospace", color: C.textDim, background: C.bg, padding: 10, borderRadius: 6, maxHeight: 200, overflow: "auto", whiteSpace: "pre-wrap", marginTop: 6 }}>
                {currentFile.text}
              </pre>
            </details>
          )}

          {/* Import button */}
          {totalExCount > 0 && (
            <div style={{ marginTop: 16 }}>
              <button onClick={handleImport} disabled={importing || !selectedClient}
                style={{ ...S.btn("primary"), width: "100%", fontSize: 16, padding: "14px 24px", opacity: (importing || !selectedClient) ? 0.5 : 1 }}>
                {importing ? "IMPORTING..." : `IMPORT ${totalExCount} EXERCISES${uploadedFiles.length > 1 ? ` (${uploadedFiles.length} DAYS)` : ""}`}
              </button>
              {!selectedClient && <div style={{ fontSize: 11, fontFamily: F.body, color: C.accentRed, marginTop: 6, textAlign: "center" }}>Select a client first</div>}
            </div>
          )}

          {/* Import result */}
          {importResult && (
            <div style={{ marginTop: 16, padding: 16, borderRadius: 8, background: importResult.success ? C.accentGreen + "15" : C.accentRed + "15", border: `1px solid ${importResult.success ? C.accentGreen : C.accentRed}33` }}>
              {importResult.success ? (
                <div>
                  <div style={{ fontSize: 18, fontFamily: F.display, color: C.accentGreen }}>IMPORT SUCCESSFUL</div>
                  <div style={{ fontSize: 13, fontFamily: F.body, color: C.textMuted, marginTop: 4 }}>
                    {importResult.count} exercises imported{importResult.days > 1 ? ` across ${importResult.days} days` : ""}{saveAsProgram ? " + saved as program template" : ""}
                  </div>
                  <button onClick={() => { setRawText(""); setParsedRows([]); setParsedData(null); setUploadedFiles([]); setImportResult(null); setWorkoutName(""); setActiveDay(0); }}
                    style={{ ...S.btn("ghost"), fontSize: 12, marginTop: 10 }}>IMPORT ANOTHER</button>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 16, fontFamily: F.display, color: C.accentRed }}>IMPORT FAILED</div>
                  <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, marginTop: 4 }}>{importResult.error}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [tab, setTab] = useState("overview");
  const [clients, setClients] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [filterClientId, setFilterClientId] = useState(null);
  const [viewLog, setViewLog] = useState(null);
  const [clientUserData, setClientUserData] = useState({}); // uid -> user doc data
  const [clientWeightLogs, setClientWeightLogs] = useState({}); // uid -> weight entries
  const [clientCheckIns, setClientCheckIns] = useState({}); // uid -> { date -> checkin }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => { setUser(u); setAuthLoaded(true); });
    return unsub;
  }, []);

  // Keep loadData for manual refresh on client add
  const loadData = async () => {
    try {
      const clientSnap = await getDocs(collection(db, "clients"));
      setClients(clientSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error("loadData:", e); }
  };

  const unsubCoachRefs = useRef([]);
  const cleanupCoach = () => { unsubCoachRefs.current.forEach(u=>{try{u();}catch{}}); unsubCoachRefs.current=[]; };

  useEffect(() => {
    if (!user) { cleanupCoach(); return; }

    // ── Clients — real-time ──────────────────────────────────────────────────
    const unsubClients = onSnapshot(collection(db, "clients"), snap => {
      const clientList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setClients(clientList);
      // For each linked client, subscribe to their user doc + weight log
      clientList.forEach(client => {
        const uid = client.userId;
        if (!uid) return;
        // User doc (profile, goals, wellbeing)
        const unsubUD = onSnapshot(doc(db, "users", uid), udSnap => {
          if (!udSnap.exists()) return;
          setClientUserData(prev => ({ ...prev, [uid]: udSnap.data() }));
        }, () => {});
        unsubCoachRefs.current.push(unsubUD);
        // Weight log
        const wlQ = query(collection(db, "weightLog"), where("userId", "==", uid), orderBy("updatedAt", "desc"));
        const unsubWL = onSnapshot(wlQ, wlSnap => {
          setClientWeightLogs(prev => ({ ...prev, [uid]: wlSnap.docs.map(d => ({ id: d.id, ...d.data() })) }));
        }, () => {});
        unsubCoachRefs.current.push(unsubWL);
        // Daily check-ins — last 30 days
        const ciQ = query(collection(db, "checkIns"), where("userId", "==", uid), orderBy("updatedAt", "desc"));
        const unsubCI = onSnapshot(ciQ, ciSnap => {
          const byDate = {};
          ciSnap.docs.forEach(d => { byDate[d.data().date] = d.data(); });
          setClientCheckIns(prev => ({ ...prev, [uid]: byDate }));
        }, () => {});
        unsubCoachRefs.current.push(unsubCI);
      });
    }, err => console.warn("clients listener:", err));
    unsubCoachRefs.current.push(unsubClients);

    // ── Workout logs — real-time ─────────────────────────────────────────────
    const logsQ = query(collection(db, "workoutLogs"), orderBy("completedAt", "desc"));
    const unsubLogs = onSnapshot(logsQ, snap => {
      setWorkoutLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, err => console.warn("logs listener:", err));
    unsubCoachRefs.current.push(unsubLogs);

    return () => { cleanupCoach(); };
  }, [user]);

  if (!authLoaded) return <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ fontSize: 36, fontFamily: F.display, color: C.accent, letterSpacing: "0.1em" }}>LOADING...</div></div>;
  if (!user) return <LoginScreen />;

  const navItems = [
    { id: "overview", label: "OVERVIEW" },
    { id: "clients", label: "CLIENTS" },
    { id: "progress", label: "PROGRESS" },
    { id: "programs", label: "PROGRAMS" },
    { id: "train", label: "TRAIN" },
    { id: "import", label: "IMPORT" },
        { id: "warmups", label: "WARM-UPS" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: F.display }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
        select option { background: ${C.card}; color: ${C.text}; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
        input::placeholder, textarea::placeholder { color: ${C.textDim}; }
        textarea { font-family: ${F.body}; color: ${C.text}; background: ${C.surface}; }
      `}</style>

      {/* Top nav */}
      <div style={{ position: "sticky", top: 0, zIndex: 100, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", padding: "0 32px", height: 56 }}>
        <div style={{ marginRight: 40 }}>
          <span style={{ fontSize: 22, color: C.accent }}>FRAME</span>
          <span style={{ fontSize: 22, color: C.text }}>WERKS</span>
          <span style={{ fontSize: 22, color: C.accentRed }}>.</span>
          <span style={{ fontSize: 10, fontFamily: F.body, color: C.textMuted, marginLeft: 8, letterSpacing: "0.2em" }}>COACH</span>
        </div>
        <div style={{ display: "flex", gap: 4, flex: 1 }}>
          {navItems.map(item => (
            <button key={item.id} onClick={() => setTab(item.id)} style={{
              background: "transparent", border: "none",
              borderBottom: `2px solid ${tab === item.id ? C.accent : "transparent"}`,
              color: tab === item.id ? C.accent : C.textMuted,
              padding: "0 16px", height: 56, cursor: "pointer",
              fontFamily: F.display, fontSize: 14, letterSpacing: "0.1em", transition: "all 0.15s",
            }}>{item.label}</button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {user.photoURL && <img src={user.photoURL} alt="" style={{ width: 30, height: 30, borderRadius: "50%", border: `1px solid ${C.border}` }} />}
          <button onClick={() => signOut(auth)} style={{ ...S.btn("dim"), fontSize: 11, padding: "6px 12px" }}>SIGN OUT</button>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 32px 60px" }}>
        {tab === "overview" && (
          <OverviewTab
            clients={clients} workoutLogs={workoutLogs}
            filterClientId={filterClientId} onFilterClient={setFilterClientId}
            onViewLog={(log) => { setViewLog(log.id); setTab("progress"); }}
          />
        )}
        {tab === "clients" && (
          <ClientsTab
            clients={clients} workoutLogs={workoutLogs}
            clientUserData={clientUserData} clientWeightLogs={clientWeightLogs}
            onAddClient={loadData}
            onSelectClient={(client) => { setSelectedClientId(client.userId || client.id); setTab("progress"); }}
          />
        )}
        {tab === "progress" && (
          <ProgressTab
            clients={clients} workoutLogs={workoutLogs}
            clientUserData={clientUserData} clientWeightLogs={clientWeightLogs}
            selectedClientId={selectedClientId} onSelectClient={setSelectedClientId}
            viewLog={viewLog} onViewLog={setViewLog}
          />
        )}
        {tab === "programs" && <ProgramsTab clients={clients} workoutLogs={workoutLogs} />}
        {tab === "train" && <TrainerTab clients={clients} workoutLogs={workoutLogs} />}
        {tab === "import" && <ImportTab clients={clients} />}
              {tab === "warmups" && <WarmupLibrary />}
      </div>
    </div>
  );
}
