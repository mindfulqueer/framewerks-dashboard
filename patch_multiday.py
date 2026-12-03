#!/usr/bin/env python3
"""Patch ImportTab for multi-day PDF parsing + add WarmupLibrary component."""
import os, re, sys

path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/App.jsx")
with open(path, 'r') as f:
    code = f.read()

changes = 0

# ============================================================
# CHANGE 1: Add parseCraftMultiDay function after parseCraftFormat
# ============================================================
old1 = '''  // ---- Simple text parser (existing) ----'''
new1 = '''  // ---- Split multi-day PDF into separate days ----
  const parseCraftMultiDay = (text) => {
    const dayRegex = /(?=Day\\s+\\d+\\s*:)/gi;
    const sections = text.split(dayRegex).filter(s => s.trim().length > 50);
    const days = [];
    let programTitle = "";
    for (const section of sections) {
      const dayMatch = section.match(/^Day\\s+(\\d+)\\s*:\\s*(.+)/im);
      if (!dayMatch) {
        const titleMatch = section.match(/^(Cycle\\s+\\d+[^\\n]*|[^\\n]*Training[^\\n]*)/im);
        if (titleMatch) programTitle = titleMatch[1].trim();
        continue;
      }
      const hasBlocks = /Block\\s+[A-Z]/i.test(section);
      const hasWarmUp = /Warm\\s*Up/i.test(section);
      if (hasBlocks || (hasWarmUp && section.length > 200)) {
        const dayData = parseCraftFormat(section);
        if (!dayData.name) dayData.name = "Day " + dayMatch[1] + ": " + dayMatch[2].trim();
        dayData.dayNumber = parseInt(dayMatch[1]);
        days.push(dayData);
      }
    }
    return { days, programTitle };
  };

  // ---- Simple text parser (existing) ----'''

if old1 in code:
    code = code.replace(old1, new1, 1)
    changes += 1
    print("OK: Added parseCraftMultiDay function")
else:
    print("SKIP: parseCraftMultiDay insert point not found")

# ============================================================
# CHANGE 2: Update detectAndParse to handle multi-day
# ============================================================
old2 = '''  const detectAndParse = (text) => {
    const hasBlockMarkers = /block\\s+[A-Z]/im.test(text);
    const hasWarmUp = /warm\\s*up/im.test(text);
    const hasDayTitle = /^day\\s*\\d+/im.test(text);
    const isCraftFormat = hasBlockMarkers && (hasWarmUp || hasDayTitle);

    if (isCraftFormat) {
      const dayData = parseCraftFormat(text);
      return { type: "craft", dayData };
    } else {
      const rows = parseSimpleText(text);
      return { type: "simple", rows };
    }
  };'''

new2 = '''  const detectAndParse = (text) => {
    const hasBlockMarkers = /block\\s+[A-Z]/im.test(text);
    const hasWarmUp = /warm\\s*up/im.test(text);
    const hasDayTitle = /day\\s*\\d+\\s*:/im.test(text);
    const isCraftFormat = hasBlockMarkers && (hasWarmUp || hasDayTitle);

    if (isCraftFormat) {
      const dayHeaders = text.match(/Day\\s+\\d+\\s*:/gi) || [];
      const uniqueDays = new Set(dayHeaders.map(h => h.match(/\\d+/)[0]));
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
  };'''

if old2 in code:
    code = code.replace(old2, new2, 1)
    changes += 1
    print("OK: Updated detectAndParse for multi-day")
else:
    print("SKIP: detectAndParse not found")

# ============================================================
# CHANGE 3: Update handlePdfUpload for multi-day results
# ============================================================
old3 = '''      const newFiles = [];
      for (const file of files) {
        const items = await extractPdfText(file);
        const text = buildLines(items);
        const result = detectAndParse(text);
        newFiles.push({
          name: file.name,
          text,
          ...result,
        });
      }
      setUploadedFiles(prev => [...prev, ...newFiles]);
      setActiveDay(uploadedFiles.length); // switch to first new file

      // If single file and craft format, auto-populate workout name
      if (newFiles.length === 1 && newFiles[0].type === "craft" && newFiles[0].dayData) {
        setWorkoutName(newFiles[0].dayData.name || file.name.replace(".pdf", ""));
      }'''

new3 = '''      const newFiles = [];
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
      if (newFiles.length > 1) { setSaveAsProgram(true); }'''

if old3 in code:
    code = code.replace(old3, new3, 1)
    changes += 1
    print("OK: Updated handlePdfUpload for multi-day")
else:
    print("SKIP: handlePdfUpload block not found")

# ============================================================
# CHANGE 4: Update section sub text
# ============================================================
old4 = '''IMPORT FROM PDF, LINK, OR PASTE FROM SPREADSHEETS'''
new4 = '''IMPORT FROM PDF, LINK, OR PASTE · MULTI-DAY PDFS AUTO-SPLIT'''
if old4 in code:
    code = code.replace(old4, new4, 1)
    changes += 1
    print("OK: Updated subtitle")
else:
    print("SKIP: subtitle not found")

# ============================================================
# CHANGE 5: Add WarmupLibrary component before ImportTab
# ============================================================
warmup_component = '''// --- Warmup Library -----------------------------------------------------------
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
                style={{ ...S.btn("ghost"), fontSize: 14, padding: "4px 8px", color: C.accentRed }}>\\u00d7</button>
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
          <div style={{ fontSize: 24, marginBottom: 8 }}>\\ud83c\\udfcb\\ufe0f</div>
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

'''

old5 = '// --- Import Tab ----------------------------------------------------------------'
new5 = warmup_component + '// --- Import Tab ----------------------------------------------------------------'

if old5 in code:
    code = code.replace(old5, new5, 1)
    changes += 1
    print("OK: Added WarmupLibrary component")
else:
    print("SKIP: ImportTab marker not found for warmup insert")

# ============================================================
# CHANGE 6: Add "warmups" nav item + Firebase imports
# ============================================================
old6 = '''{ id: "import", label: "IMPORT" },'''
new6 = '''{ id: "import", label: "IMPORT" },
        { id: "warmups", label: "WARM-UPS" },'''

if old6 in code:
    code = code.replace(old6, new6, 1)
    changes += 1
    print("OK: Added warmups nav item")
else:
    print("SKIP: nav items not found")

# ============================================================
# CHANGE 7: Add warmups tab rendering
# ============================================================
old7 = '''{tab === "import" && <ImportTab clients={clients} />}'''
new7 = '''{tab === "import" && <ImportTab clients={clients} />}
              {tab === "warmups" && <WarmupLibrary />}'''

if old7 in code:
    code = code.replace(old7, new7, 1)
    changes += 1
    print("OK: Added warmups tab rendering")
else:
    print("SKIP: import tab rendering not found")

# ============================================================
# CHANGE 8: Add deleteDoc and updateDoc to Firebase imports
# ============================================================
# Check if deleteDoc is already imported
if 'deleteDoc' not in code:
    old8 = 'addDoc, collection, onSnapshot'
    new8 = 'addDoc, collection, onSnapshot, deleteDoc, updateDoc'
    if old8 in code:
        code = code.replace(old8, new8, 1)
        changes += 1
        print("OK: Added deleteDoc, updateDoc imports")
    else:
        # Try alternate import pattern
        old8b = 'addDoc, collection,'
        if old8b in code:
            new8b = 'addDoc, collection, deleteDoc, updateDoc,'
            code = code.replace(old8b, new8b, 1)
            changes += 1
            print("OK: Added deleteDoc, updateDoc imports (alt)")
        else:
            print("SKIP: Firebase imports not found")
else:
    print("SKIP: deleteDoc already imported")

# Check if 'doc' function is imported (needed for updateDoc/deleteDoc)
if "'doc'" not in code and ', doc,' not in code and ', doc ' not in code:
    # Check if doc is used as a variable name elsewhere first
    if 'doc(db' not in code:
        old_doc = 'getDoc,'
        if old_doc in code:
            print("SKIP: doc might already be imported via getDoc pattern")
        else:
            # Try to add doc import
            old_doc2 = 'deleteDoc, updateDoc'
            new_doc2 = 'deleteDoc, updateDoc, doc'
            if old_doc2 in code:
                code = code.replace(old_doc2, new_doc2, 1)
                changes += 1
                print("OK: Added doc import")
    else:
        print("SKIP: doc function likely already imported")

# ============================================================
# CHANGE 9: Add "Save warm-up as template" to ImportTab
# ============================================================
old9 = '''            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: F.body, fontSize: 13, color: C.text }}>
              <input type="checkbox" checked={saveAsProgram} onChange={e => setSaveAsProgram(e.target.checked)}
                style={{ accentColor: C.accent }} />
              Also save as a reusable program template
            </label>'''
new9 = '''            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: F.body, fontSize: 13, color: C.text }}>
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
            )}'''

if old9 in code:
    code = code.replace(old9, new9, 1)
    changes += 1
    print("OK: Added warm-up template save option in ImportTab")
else:
    print("SKIP: Save as program checkbox not found")

with open(path, 'w') as f:
    f.write(code)

print(f"\nDone: {changes} changes applied. File size: {len(code)} chars")
