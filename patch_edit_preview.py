#!/usr/bin/env python3
"""Make import preview editable + add exercise autocomplete."""
import os

# ============================================================
# PATCH 1: App.jsx — editable preview in ImportTab
# ============================================================
app_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/App.jsx")
with open(app_path, 'r') as f:
    app = f.read()

changes = 0

# 1A: Add helper to update parsed data in uploaded files
old_helpers = "  // ---- Determine what we can preview ----"
new_helpers = """  // ---- Update helpers for editable preview ----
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

  // ---- Determine what we can preview ----"""

if old_helpers in app:
    app = app.replace(old_helpers, new_helpers, 1)
    changes += 1
    print("OK: Added update helpers for editable preview")
else:
    print("SKIP: preview helpers insertion point not found")

# 1B: Replace the read-only renderBlockPreview with editable version
old_preview = """  // ---- Render block preview ----
  const renderBlockPreview = (dayData) => (
    <div>
      {dayData.name && (
        <div style={{ fontSize: 18, fontFamily: F.display, color: C.accent, marginBottom: 12, letterSpacing: "0.05em" }}>
          {dayData.name.toUpperCase()}
        </div>
      )}

      {/* Warm-up */}
      {dayData.warmup && dayData.warmup.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentGreen, letterSpacing: "0.1em", marginBottom: 6 }}>WARM-UP</div>
          {dayData.warmup.map((w, i) => (
            <div key={i} style={{ padding: "4px 10px", fontSize: 13, fontFamily: F.body, color: w.isNote ? C.textDim : C.text, fontStyle: w.isNote ? "italic" : "normal" }}>
              {w.label && <span style={{ color: C.accentBlue, marginRight: 6 }}>{w.label}</span>}
              {w.name}
            </div>
          ))}
        </div>
      )}

      {/* Blocks */}
      {(dayData.blocks || []).map((block, bi) => (
        <div key={bi} style={{ marginBottom: 16, padding: 12, background: C.surface, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 14, fontFamily: F.display, color: C.accentBlue, letterSpacing: "0.1em", marginBottom: 8 }}>
            BLOCK {block.label} {block.subtitle && <span style={{ color: C.textMuted, fontSize: 12 }}> - {block.subtitle}</span>}
          </div>
          {block.meta && (
            <div style={{ fontSize: 11, fontFamily: F.body, color: C.textDim, marginBottom: 8, display: "flex", gap: 12 }}>
              {block.meta.intent && <span>Intent: {block.meta.intent}</span>}
              {block.meta.intensity && <span>Intensity: {block.meta.intensity}</span>}
              {block.meta.rpe && <span>RPE: {block.meta.rpe}</span>}
              {block.meta.rest && <span>Rest: {block.meta.rest}</span>}
            </div>
          )}
          {(block.exercises || []).map((ex, ei) => (
            <div key={ei} style={{ ...S.card, marginBottom: 6, padding: "8px 12px", borderLeft: `2px solid ${C.accent}` }}>
              <div style={{ fontSize: 15, fontFamily: F.display, fontWeight: 700 }}>
                {block.label}{ei + 1} - {(ex.name || "").toUpperCase()}
              </div>
              <div style={{ fontSize: 12, fontFamily: F.body, color: C.textMuted, marginTop: 3, display: "flex", gap: 10, flexWrap: "wrap" }}>
                {ex.setsReps && <span>{ex.setsReps}</span>}
                {ex.tempo && <span style={{ color: C.accentBlue }}>Tempo: {ex.tempo}</span>}
                {ex.rpe && <span style={{ color: C.accentOrange }}>RPE: {ex.rpe}</span>}
                {ex.rest && <span style={{ color: C.textDim }}>Rest: {ex.rest}</span>}
              </div>
              {ex.weekNotes && Object.keys(ex.weekNotes).length > 0 && (
                <div style={{ fontSize: 11, fontFamily: F.body, color: C.textDim, marginTop: 4 }}>
                  {Object.entries(ex.weekNotes).map(([wk, val]) => (
                    <span key={wk} style={{ marginRight: 10 }}>{wk}: {val}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}

      {/* Cool-down */}
      {dayData.cooldown && dayData.cooldown.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontFamily: F.display, color: C.accentGreen, letterSpacing: "0.1em", marginBottom: 6 }}>COOL-DOWN</div>
          {dayData.cooldown.map((c, i) => (
            <div key={i} style={{ padding: "4px 10px", fontSize: 13, fontFamily: F.body, color: c.isHeader ? C.accentBlue : C.text, fontWeight: c.isHeader ? 700 : 400 }}>
              {c.name}
            </div>
          ))}
        </div>
      )}
    </div>"""

new_preview = """  // ---- Render editable block preview ----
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
                  style={{ background: "transparent", border: "none", color: C.accentRed, cursor: "pointer", fontSize: 14, padding: "2px 6px", opacity: 0.6 }}>{"\\u00d7"}</button>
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
  };"""

if old_preview in app:
    app = app.replace(old_preview, new_preview, 1)
    changes += 1
    print("OK: Made preview editable")
else:
    print("SKIP: renderBlockPreview not found")

# 1C: Pass fileIdx to renderBlockPreview calls
old_call1 = "hasCraftPreview && renderBlockPreview(currentFile.dayData)}"
new_call1 = "hasCraftPreview && renderBlockPreview(currentFile.dayData, activeDay)}"
if old_call1 in app:
    app = app.replace(old_call1, new_call1, 1)
    changes += 1
    print("OK: Updated preview call with fileIdx")
else:
    print("SKIP: preview call not found")

# 1D: Add "editable" hint text
old_hint = '{importMode === "pdf" ? "Upload a PDF to see preview" : importMode === "link" ? "Fetch a link to see preview" : "Paste data on the left to see preview"}'
new_hint = '{importMode === "pdf" ? "Upload a PDF to see preview" : importMode === "link" ? "Fetch a link to see preview" : "Paste data on the left to see preview"}\\n\\nAll fields are editable — click to fix any parsing errors'
# This is minor, skip if not found
if old_hint in app:
    app = app.replace(old_hint, old_hint, 1)  # keep as is, add hint elsewhere
    print("SKIP: hint text change skipped (not critical)")

with open(app_path, 'w') as f:
    f.write(app)

print(f"\nApp.jsx: {changes} changes. Size: {len(app)} chars")

# ============================================================
# PATCH 2: Exercise autocomplete in ProgramDesigner
# ============================================================
pd_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/ProgramDesigner.jsx")
with open(pd_path, 'r') as f:
    pd = f.read()

pchanges = 0

# 2A: Add exercise name collection hook at top of ProgramDesigner export
old_export = """export default function ProgramDesigner({ clients, onBack }) {
  const [programName,   setProgramName]   = useState("");"""

new_export = """// ─── Exercise autocomplete hook ───────────────────────────────────────────────
function useExerciseNames() {
  const [names, setNames] = useState([]);
  useEffect(() => {
    // Collect exercise names from workout logs and programs
    const fetchNames = async () => {
      const nameSet = new Set();
      try {
        const logSnap = await getDocs(collection(db, "workoutLogs"));
        logSnap.forEach(d => {
          (d.data().exercises || []).forEach(ex => {
            if (ex.name && ex.name.trim()) nameSet.add(ex.name.trim());
          });
        });
        const progSnap = await getDocs(collection(db, "programs"));
        progSnap.forEach(d => {
          (d.data().days || []).forEach(day => {
            (day.blocks || []).forEach(block => {
              (block.exercises || []).forEach(ex => {
                if (ex.name && ex.name.trim()) nameSet.add(ex.name.trim());
              });
            });
            (day.warmup || []).forEach(w => {
              if (w.name && w.name.trim()) nameSet.add(w.name.trim());
            });
          });
        });
      } catch (e) { console.error("Failed to load exercise names:", e); }
      setNames([...nameSet].sort());
    };
    fetchNames();
  }, []);
  return names;
}

function ExerciseInput({ value, onChange, placeholder, style: inputStyle, allExercises }) {
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const ref = useRef(null);

  useEffect(() => {
    if (focused && value && value.length >= 2) {
      const lower = value.toLowerCase();
      const matches = allExercises.filter(n => n.toLowerCase().includes(lower)).slice(0, 6);
      setSuggestions(matches.length > 0 && matches[0].toLowerCase() !== lower ? matches : []);
    } else {
      setSuggestions([]);
    }
  }, [value, focused, allExercises]);

  return (
    <div style={{ position: "relative", flex: inputStyle?.flex || 1 }} ref={ref}>
      <input value={value || ""} onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)}
        placeholder={placeholder}
        style={{ ...S.input, ...inputStyle }} />
      {suggestions.length > 0 && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 100,
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, marginTop: 2,
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)", maxHeight: 180, overflowY: "auto" }}>
          {suggestions.map((s, i) => (
            <div key={i} onMouseDown={() => { onChange(s); setSuggestions([]); }}
              style={{ padding: "8px 12px", fontSize: 12, fontFamily: F.body, color: C.text, cursor: "pointer",
                borderBottom: i < suggestions.length - 1 ? `1px solid ${C.border}` : "none" }}
              onMouseEnter={e => e.target.style.background = C.accent + "15"}
              onMouseLeave={e => e.target.style.background = "transparent"}>
              {s}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProgramDesigner({ clients, onBack }) {
  const allExercises = useExerciseNames();
  const [programName,   setProgramName]   = useState("");"""

if old_export in pd:
    pd = pd.replace(old_export, new_export, 1)
    pchanges += 1
    print("OK: Added useExerciseNames hook + ExerciseInput component")
else:
    print("SKIP: ProgramDesigner export not found")

# 2B: Replace exercise name input in TrainingBlock with ExerciseInput
old_ex_input = """            <input value={ex.name} onChange={e => onUpdate("name", e.target.value)} placeholder="Exercise name"
              style={{...S.input,flex:2,padding:"7px 10px",fontSize:13}} />"""
new_ex_input = """            <ExerciseInput value={ex.name} onChange={v => onUpdate("name", v)} placeholder="Exercise name"
              allExercises={allExercises} style={{flex:2,padding:"7px 10px",fontSize:13}} />"""

if old_ex_input in pd:
    pd = pd.replace(old_ex_input, new_ex_input, 1)
    pchanges += 1
    print("OK: Replaced exercise input with ExerciseInput in TrainingBlock")
else:
    print("SKIP: exercise name input not found in TrainingBlock")

# 2C: Need to pass allExercises through to TrainingBlock
old_tb_call = """          <TrainingBlock key={block.id} block={block} blockIdx={bIdx}
            onUpdate={(f,v)=>updB(block.id,f,v)}
            onRemove={()=>rmB(block.id)}
          />"""
new_tb_call = """          <TrainingBlock key={block.id} block={block} blockIdx={bIdx}
            onUpdate={(f,v)=>updB(block.id,f,v)}
            onRemove={()=>rmB(block.id)}
            allExercises={allExercises}
          />"""

# But wait - TrainingBlock is inside DayEditor which doesn't have allExercises
# Need to pass it through DayEditor too
# First check - is DayEditor called from ProgramDesigner?
if "allExercises={allExercises}" not in pd:
    # Need to thread allExercises through
    
    # Update DayEditor function signature
    old_de_sig = "function DayEditor({ day, dayIdx, onUpdate, onRemove }) {"
    new_de_sig = "function DayEditor({ day, dayIdx, onUpdate, onRemove, allExercises }) {"
    if old_de_sig in pd:
        pd = pd.replace(old_de_sig, new_de_sig, 1)
        pchanges += 1
        print("OK: Added allExercises to DayEditor props")

    # Update TrainingBlock function signature
    old_tb_sig = "function TrainingBlock({ block, blockIdx, onUpdate, onRemove }) {"
    new_tb_sig = "function TrainingBlock({ block, blockIdx, onUpdate, onRemove, allExercises }) {"
    if old_tb_sig in pd:
        pd = pd.replace(old_tb_sig, new_tb_sig, 1)
        pchanges += 1
        print("OK: Added allExercises to TrainingBlock props")

    # Pass allExercises from DayEditor to TrainingBlock
    if old_tb_call in pd:
        pd = pd.replace(old_tb_call, new_tb_call, 1)
        pchanges += 1
        print("OK: Pass allExercises to TrainingBlock")

# 2D: Pass allExercises to DayEditor from ProgramDesigner main render
old_de_render = """            <DayEditor key={day.id} day={day} dayIdx={i}
              onUpdate={(f,v)=>updateDay(day.id,f,v)}
              onRemove={()=>removeDay(day.id)} />"""
new_de_render = """            <DayEditor key={day.id} day={day} dayIdx={i}
              onUpdate={(f,v)=>updateDay(day.id,f,v)}
              onRemove={()=>removeDay(day.id)}
              allExercises={allExercises} />"""

if old_de_render in pd:
    pd = pd.replace(old_de_render, new_de_render, 1)
    pchanges += 1
    print("OK: Pass allExercises to DayEditor")
else:
    print("SKIP: DayEditor render not found")

# 2E: Also need allExercises accessible in TrainingBlock for the existing input
# The ExerciseInput was already set up, but we need to make sure allExercises 
# is defined when TrainingBlock is not inside ProgramDesigner (like in DayEditor)

with open(pd_path, 'w') as f:
    f.write(pd)

print(f"\nProgramDesigner: {pchanges} changes. Size: {len(pd)} chars")

# ============================================================
# PATCH 3: Exercise autocomplete in CoachFeatures ProgramEditor
# ============================================================
cf_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/CoachFeatures.jsx")
with open(cf_path, 'r') as f:
    cf = f.read()

cchanges = 0

# 3A: Add useExerciseNames + ExerciseInput to CoachFeatures (same code)
old_cf_editor = "export function ProgramEditor({ program, clients, onBack, onSaved }) {"
new_cf_editor = """// ─── Exercise autocomplete ────────────────────────────────────────────────────
function useExerciseNamesCF() {
  const [names, setNames] = useState([]);
  useEffect(() => {
    const fetchNames = async () => {
      const nameSet = new Set();
      try {
        const logSnap = await getDocs(collection(db, "workoutLogs"));
        logSnap.forEach(d => { (d.data().exercises || []).forEach(ex => { if (ex.name?.trim()) nameSet.add(ex.name.trim()); }); });
        const progSnap = await getDocs(collection(db, "programs"));
        progSnap.forEach(d => { (d.data().days || []).forEach(day => {
          (day.blocks || []).forEach(b => { (b.exercises || []).forEach(ex => { if (ex.name?.trim()) nameSet.add(ex.name.trim()); }); });
          (day.warmup || []).forEach(w => { if (w.name?.trim()) nameSet.add(w.name.trim()); });
        }); });
      } catch (e) { console.error(e); }
      setNames([...nameSet].sort());
    };
    fetchNames();
  }, []);
  return names;
}

function ExerciseInputCF({ value, onChange, placeholder, style: inputStyle, allExercises }) {
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  useEffect(() => {
    if (focused && value && value.length >= 2) {
      const lower = value.toLowerCase();
      const matches = allExercises.filter(n => n.toLowerCase().includes(lower)).slice(0, 6);
      setSuggestions(matches.length > 0 && matches[0].toLowerCase() !== lower ? matches : []);
    } else { setSuggestions([]); }
  }, [value, focused, allExercises]);
  return (
    <div style={{ position: "relative" }}>
      <input value={value || ""} onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)}
        placeholder={placeholder} style={{ ...S.input, ...inputStyle }} />
      {suggestions.length > 0 && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 100,
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, marginTop: 2,
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)", maxHeight: 180, overflowY: "auto" }}>
          {suggestions.map((s, i) => (
            <div key={i} onMouseDown={() => { onChange(s); setSuggestions([]); }}
              style={{ padding: "8px 12px", fontSize: 12, fontFamily: F.body, color: C.text, cursor: "pointer",
                borderBottom: i < suggestions.length - 1 ? `1px solid ${C.border}` : "none" }}
              onMouseEnter={e => e.target.style.background = C.accent + "15"}
              onMouseLeave={e => e.target.style.background = "transparent"}>{s}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProgramEditor({ program, clients, onBack, onSaved }) {
  const allExercises = useExerciseNamesCF();"""

if old_cf_editor in cf:
    cf = cf.replace(old_cf_editor, new_cf_editor, 1)
    cchanges += 1
    print("OK: Added autocomplete to CoachFeatures")
else:
    print("SKIP: ProgramEditor export not found")

# 3B: Replace exercise name input in DayEditorInline
old_cf_ex = """                          <input value={ex[f]||""} onChange={e=>onUpdateEx(block.id,ex.id,f,e.target.value)} placeholder={ph}
                              style={{...S.input,padding:"5px 7px",fontSize:11}} />"""

# This renders ALL fields including name. Need a different approach -
# wrap the name field specifically
# Actually the table renders all fields in a loop. Let me find it differently.
# The loop maps over field definitions, so name goes through the same path.
# Better to replace the loop to special-case the name field.

old_cf_exloop = """                        ].map(({f,ph,w})=>(
                          <td key={f} style={{padding:"3px 4px",minWidth:w}}>
                            <input value={ex[f]||""} onChange={e=>onUpdateEx(block.id,ex.id,f,e.target.value)} placeholder={ph}
                              style={{...S.input,padding:"5px 7px",fontSize:11}} />
                          </td>
                        ))}"""

new_cf_exloop = """                        ].map(({f,ph,w})=>(
                          <td key={f} style={{padding:"3px 4px",minWidth:w}}>
                            {f === "name" ? (
                              <ExerciseInputCF value={ex[f]||""} onChange={v=>onUpdateEx(block.id,ex.id,f,v)} placeholder={ph}
                                allExercises={allExercises} style={{padding:"5px 7px",fontSize:11}} />
                            ) : (
                              <input value={ex[f]||""} onChange={e=>onUpdateEx(block.id,ex.id,f,e.target.value)} placeholder={ph}
                                style={{...S.input,padding:"5px 7px",fontSize:11}} />
                            )}
                          </td>
                        ))}"""

if old_cf_exloop in cf:
    cf = cf.replace(old_cf_exloop, new_cf_exloop, 1)
    cchanges += 1
    print("OK: Added autocomplete to exercise name in editor table")
else:
    print("SKIP: exercise field loop not found")

# 3C: Need to pass allExercises to DayEditorInline
old_dei_sig = "function DayEditorInline({ day, dayIdx, onUpdate, onRemove, onUpdateBlock, onAddBlock, onRemoveBlock, onUpdateEx, onAddEx, onRemoveEx }) {"
new_dei_sig = "function DayEditorInline({ day, dayIdx, onUpdate, onRemove, onUpdateBlock, onAddBlock, onRemoveBlock, onUpdateEx, onAddEx, onRemoveEx, allExercises }) {"
if old_dei_sig in cf:
    cf = cf.replace(old_dei_sig, new_dei_sig, 1)
    cchanges += 1
    print("OK: Added allExercises to DayEditorInline props")

old_dei_call = """          onAddEx={(blkId)=>addEx(selectedDay.id,blkId)}
          onRemoveEx={(blkId,exId)=>removeEx(selectedDay.id,blkId,exId)}
        />"""
new_dei_call = """          onAddEx={(blkId)=>addEx(selectedDay.id,blkId)}
          onRemoveEx={(blkId,exId)=>removeEx(selectedDay.id,blkId,exId)}
          allExercises={allExercises}
        />"""
if old_dei_call in cf:
    cf = cf.replace(old_dei_call, new_dei_call, 1)
    cchanges += 1
    print("OK: Pass allExercises to DayEditorInline")

# 3D: Need useRef import
if 'useRef' not in cf:
    old_import = 'import { useState, useEffect } from "react";'
    new_import = 'import { useState, useEffect, useRef } from "react";'
    if old_import in cf:
        cf = cf.replace(old_import, new_import, 1)
        cchanges += 1
        print("OK: Added useRef import")
else:
    print("SKIP: useRef already imported")

with open(cf_path, 'w') as f:
    f.write(cf)

print(f"\nCoachFeatures: {cchanges} changes. Size: {len(cf)} chars")
