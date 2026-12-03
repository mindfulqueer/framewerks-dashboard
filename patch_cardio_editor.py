#!/usr/bin/env python3
"""Add cardio toggle to DayEditorInline in CoachFeatures.jsx."""
import os

path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/CoachFeatures.jsx")
with open(path, 'r') as f:
    code = f.read()

changes = 0

# 1: Add Strength/Cardio toggle to the day header in DayEditorInline
old1 = """      {/* Day name + remove */}
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
        <div style={{fontSize:28,fontFamily:F.display,color:C.accent,minWidth:36}}>D{dayIdx+1}</div>
        <input value={day.name} onChange={e=>onUpdate("name",e.target.value)}
          style={{...S.input,flex:1,fontSize:16,fontFamily:F.display,letterSpacing:"0.05em"}} />
        <button onClick={onRemove} style={{...S.btn("danger"),fontSize:12,padding:"6px 12px"}}>REMOVE DAY</button>
      </div>

      {/* Warm up */}"""

new1 = """      {/* Day name + type toggle + remove */}
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
        <div style={{fontSize:28,fontFamily:F.display,color:C.accent,minWidth:36}}>D{dayIdx+1}</div>
        <input value={day.name} onChange={e=>onUpdate("name",e.target.value)}
          style={{...S.input,width:200,fontSize:16,fontFamily:F.display,letterSpacing:"0.05em"}} />
        <div style={{display:"flex",gap:0,borderRadius:8,overflow:"hidden",border:`1px solid ${C.border}`}}>
          {["strength","cardio"].map(t => (
            <button key={t} onClick={() => {
              if (t === "cardio" && (day.type||"strength") !== "cardio") {
                onUpdate("type", "cardio");
                if (!day.cardio) onUpdate("cardio", { modality: "", mode: "", effort: "", targetHR: "", time: "", notes: "" });
              } else if (t === "strength" && day.type === "cardio") {
                onUpdate("type", "strength");
                if (!day.blocks || day.blocks.length === 0) onUpdate("blocks", [{id:mkId(),name:"Block A",type:"straight",exercises:[]}]);
              }
            }} style={{
              padding:"6px 14px", border:"none", cursor:"pointer", fontSize:11, fontFamily:F.display,
              letterSpacing:"0.1em", transition:"all 0.15s",
              background: (day.type || "strength") === t ? (t === "cardio" ? C.accentGreen : C.accent) : "transparent",
              color: (day.type || "strength") === t ? "#000" : C.textMuted,
            }}>{t.toUpperCase()}</button>
          ))}
        </div>
        <button onClick={onRemove} style={{...S.btn("danger"),fontSize:12,padding:"6px 12px",marginLeft:"auto"}}>REMOVE DAY</button>
      </div>

      {/* Cardio layout */}
      {day.type === "cardio" ? (
        <div style={{padding:16, background:C.card, borderRadius:10, border:`1px solid ${C.accentGreen}33`}}>
          <div style={{fontSize:14,fontFamily:F.display,color:C.accentGreen,marginBottom:14,letterSpacing:"0.05em"}}>CARDIO SESSION</div>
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
                placeholder="e.g. RPE 6-7" style={{...S.input, padding:"8px 11px"}} />
            </div>
            <div>
              <label style={S.label}>TARGET HEART RATE</label>
              <input value={day.cardio?.targetHR || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), targetHR: e.target.value})}
                placeholder="e.g. 65-75%" style={{...S.input, padding:"8px 11px"}} />
            </div>
            <div>
              <label style={S.label}>TIME</label>
              <input value={day.cardio?.time || ""} onChange={e => onUpdate("cardio", {...(day.cardio||{}), time: e.target.value})}
                placeholder="e.g. 30 min" style={{...S.input, padding:"8px 11px"}} />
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
      {/* Warm up */}"""

if old1 in code:
    code = code.replace(old1, new1, 1)
    changes += 1
    print("OK: Added type toggle + cardio UI to DayEditorInline")
else:
    print("SKIP: DayEditorInline header not found")

# 2: Close the strength conditional (after cool down breathing section)
# Find the breathing pattern section end and close the conditional
old2 = """        </div>
      </div>
    </div>
  );
}

// ─── Calendar view"""

new2 = """        </div>
      </div>
      </>
      )}
    </div>
  );
}

// ─── Calendar view"""

if old2 in code:
    code = code.replace(old2, new2, 1)
    changes += 1
    print("OK: Closed strength conditional in DayEditorInline")
else:
    print("SKIP: DayEditorInline end not found")

# 3: Update overview cards to show cardio indicator
old3 = """                  {(day.blocks||[]).reduce((s,b)=>s+(b.exercises?.length||0),0)} exercises · {day.blocks?.length||0} blocks"""
new3 = """                  {day.type === "cardio" ? `Cardio · ${day.cardio?.modality || "TBD"} · ${day.cardio?.time || ""}` : `${(day.blocks||[]).reduce((s,b)=>s+(b.exercises?.length||0),0)} exercises · ${day.blocks?.length||0} blocks`}"""

if old3 in code:
    code = code.replace(old3, new3, 1)
    changes += 1
    print("OK: Updated overview card to show cardio info")
else:
    print("SKIP: overview card text not found")

# 4: Add mkId to the imports/scope if not already there
if 'const mkId' not in code:
    old4 = 'const S = {'
    new4 = 'const mkId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;\n\nconst S = {'
    if old4 in code:
        code = code.replace(old4, new4, 1)
        changes += 1
        print("OK: Added mkId utility")
    else:
        print("SKIP: S constant not found for mkId insert")
else:
    print("SKIP: mkId already exists")

with open(path, 'w') as f:
    f.write(code)

print(f"\nDone: {changes} changes applied. File size: {len(code)} chars")
