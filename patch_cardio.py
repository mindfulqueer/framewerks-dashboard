#!/usr/bin/env python3
"""Add cardio day type to ProgramDesigner and TrainerTab in App.jsx."""
import os

# ============================================================
# PATCH 1: ProgramDesigner.jsx — add cardio day type
# ============================================================
pd_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/ProgramDesigner.jsx")
with open(pd_path, 'r') as f:
    pd = f.read()

changes = 0

# 1A: Update mkDay to include type field
old_mkday = "const mkDay = (idx) => ({ id: mkId(), name: `Day ${idx + 1}`, warmup: [], blocks: [mkBlk(0)], cooldown: { exercises: [], breathing: { pattern: \"4-4-4-4\", notes: \"\" } } });"
new_mkday = """const mkDay = (idx) => ({ id: mkId(), name: `Day ${idx + 1}`, type: "strength", warmup: [], blocks: [mkBlk(0)], cooldown: { exercises: [], breathing: { pattern: "4-4-4-4", notes: "" } } });
const mkCardioDay = (idx) => ({ id: mkId(), name: `Day ${idx + 1}`, type: "cardio", cardio: { modality: "", mode: "", effort: "", targetHR: "", time: "", notes: "" } });"""

if old_mkday in pd:
    pd = pd.replace(old_mkday, new_mkday, 1)
    changes += 1
    print("OK: Updated mkDay + added mkCardioDay")
else:
    print("SKIP: mkDay not found")

# 1B: Add type toggle + cardio UI to DayEditor
old_dayheader = """      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:20 }}>
        <div style={{fontSize:32, fontFamily:F.display, color:C.accent, lineHeight:1}}>D{dayIdx+1}</div>
        <input value={day.name} onChange={e=>onUpdate("name",e.target.value)}
          style={{...S.input, width:230, padding:"8px 12px", fontSize:15}} />
        <button onClick={onRemove} style={{...S.btn("dim"), fontSize:11, padding:"6px 12px", marginLeft:"auto", color:C.accentRed, borderColor:C.accentRed+"44"}}>
          REMOVE DAY
        </button>
      </div>

      {/* Warm Up */}"""

new_dayheader = """      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
        <div style={{fontSize:32, fontFamily:F.display, color:C.accent, lineHeight:1}}>D{dayIdx+1}</div>
        <input value={day.name} onChange={e=>onUpdate("name",e.target.value)}
          style={{...S.input, width:200, padding:"8px 12px", fontSize:15}} />
        <div style={{display:"flex", gap:0, borderRadius:8, overflow:"hidden", border:`1px solid ${C.border}`}}>
          {["strength","cardio"].map(t => (
            <button key={t} onClick={() => {
              if (t === "cardio" && day.type !== "cardio") {
                onUpdate("type", "cardio");
                if (!day.cardio) onUpdate("cardio", { modality: "", mode: "", effort: "", targetHR: "", time: "", notes: "" });
              } else if (t === "strength" && day.type === "cardio") {
                onUpdate("type", "strength");
                if (!day.blocks || day.blocks.length === 0) onUpdate("blocks", [mkBlk(0)]);
              }
            }} style={{
              padding:"6px 14px", border:"none", cursor:"pointer", fontSize:11, fontFamily:F.display,
              letterSpacing:"0.1em", transition:"all 0.15s",
              background: (day.type || "strength") === t ? (t === "cardio" ? C.accentGreen : C.accent) : "transparent",
              color: (day.type || "strength") === t ? "#000" : C.textMuted,
            }}>{t.toUpperCase()}</button>
          ))}
        </div>
        <button onClick={onRemove} style={{...S.btn("dim"), fontSize:11, padding:"6px 12px", marginLeft:"auto", color:C.accentRed, borderColor:C.accentRed+"44"}}>
          REMOVE DAY
        </button>
      </div>

      {/* Cardio Layout */}
      {day.type === "cardio" ? (
        <div style={{padding:16, background:C.card, borderRadius:10, border:`1px solid ${C.accentGreen}33`}}>
          {secHd("\\ud83c\\udfc3","CARDIO SESSION",C.accentGreen)}
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12}}>
            <div>
              <label style={S.label}>MODALITY</label>
              <input value={day.cardio?.modality || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), modality: e.target.value})}
                placeholder="e.g. Running, Cycling, Rowing, Swimming"
                style={{...S.input, padding:"8px 11px"}} />
            </div>
            <div>
              <label style={S.label}>MODE</label>
              <div style={{display:"flex", gap:6}}>
                {["Steady State","Intervals"].map(m => (
                  <button key={m} onClick={() => onUpdate("cardio", {...(day.cardio||{}), mode: m})}
                    style={{
                      flex:1, padding:"8px 10px", borderRadius:8, border:`1px solid ${C.border}`, cursor:"pointer",
                      fontSize:12, fontFamily:F.body, transition:"all 0.15s",
                      background: day.cardio?.mode === m ? C.accentGreen+"25" : "transparent",
                      color: day.cardio?.mode === m ? C.accentGreen : C.textMuted,
                      borderColor: day.cardio?.mode === m ? C.accentGreen+"66" : C.border,
                    }}>{m}</button>
                ))}
                <input value={!["Steady State","Intervals"].includes(day.cardio?.mode||"") ? (day.cardio?.mode||"") : ""}
                  onChange={e => onUpdate("cardio", {...(day.cardio||{}), mode: e.target.value})}
                  placeholder="Custom..."
                  style={{...S.input, flex:1, padding:"8px 10px", fontSize:12}} />
              </div>
            </div>
          </div>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:12}}>
            <div>
              <label style={S.label}>EFFORT (RPE)</label>
              <input value={day.cardio?.effort || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), effort: e.target.value})}
                placeholder="e.g. RPE 6-7"
                style={{...S.input, padding:"8px 11px"}} />
            </div>
            <div>
              <label style={S.label}>TARGET HEART RATE</label>
              <input value={day.cardio?.targetHR || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), targetHR: e.target.value})}
                placeholder="e.g. 65-75%"
                style={{...S.input, padding:"8px 11px"}} />
            </div>
            <div>
              <label style={S.label}>TIME</label>
              <input value={day.cardio?.time || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), time: e.target.value})}
                placeholder="e.g. 30 min, 45 min"
                style={{...S.input, padding:"8px 11px"}} />
            </div>
          </div>
          <div>
            <label style={S.label}>NOTES</label>
            <textarea value={day.cardio?.notes || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), notes: e.target.value})}
              placeholder="Specific instructions, intervals breakdown, terrain notes..."
              rows={3} style={{...S.input, resize:"vertical"}} />
          </div>
        </div>
      ) : (
      <>
      {/* Warm Up */}"""

if old_dayheader in pd:
    pd = pd.replace(old_dayheader, new_dayheader, 1)
    changes += 1
    print("OK: Added type toggle + cardio UI")
else:
    print("SKIP: day header not found")

# 1C: Close the conditional for strength (after cool down section)
old_dayend = """        </div>
      </div>
    </div>
  );
}

// ─── Main export"""

new_dayend = """        </div>
      </div>
      </>
      )}
    </div>
  );
}

// ─── Main export"""

if old_dayend in pd:
    pd = pd.replace(old_dayend, new_dayend, 1)
    changes += 1
    print("OK: Closed strength conditional")
else:
    print("SKIP: day end not found")

# 1D: Fix the emoji - use JSX expression for runner emoji
pd = pd.replace('"\\ud83c\\udfc3"', '{"\\ud83c\\udfc3"}')
print("OK: Fixed emoji syntax")

with open(pd_path, 'w') as f:
    f.write(pd)

print(f"\nProgramDesigner: {changes} changes. Size: {len(pd)} chars")

# ============================================================
# PATCH 2: App.jsx — update TrainerTab to show cardio layout
# ============================================================
app_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/App.jsx")
with open(app_path, 'r') as f:
    app = f.read()

achanges = 0

# 2A: Find where the TrainerTab renders day content and add cardio check
# Find the trainer tab's day rendering
# The TrainerTab loops through program days and renders blocks
# Let me find where it renders the blocks for the active day

# In the program view in TrainerTab, look for blocks rendering
old_trainer_blocks = """      {day && (day.blocks || []).map((block, bi) => ("""

# We need to wrap this in a strength check and add cardio alternative
new_trainer_blocks = """      {day && day.type === "cardio" ? (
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
        </div>
      ) : day && (day.blocks || []).map((block, bi) => ("""

if old_trainer_blocks in app:
    app = app.replace(old_trainer_blocks, new_trainer_blocks, 1)
    achanges += 1
    print("OK: Added cardio layout to TrainerTab")
else:
    print("SKIP: TrainerTab blocks not found")

# 2B: Also update the program list to show cardio indicator
old_prog_summary = """days":"blocks"} · {totalExercises} exercises"""
new_prog_summary = """days":"blocks"} · {totalExercises} exercises{(program.days||[]).some(d=>d.type==="cardio") ? " · includes cardio" : ""}"""

if old_prog_summary in app:
    app = app.replace(old_prog_summary, new_prog_summary, 1)
    achanges += 1
    print("OK: Added cardio indicator to program list")
else:
    print("SKIP: program summary not found")

with open(app_path, 'w') as f:
    f.write(app)

print(f"\nApp.jsx: {achanges} changes. Size: {len(app)} chars")
print(f"\nTotal: {changes + achanges} changes applied")
