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
    const hasDayTitle = /^day\s*\d+/im.test(text);
    const isCraftFormat = hasBlockMarkers && (hasWarmUp || hasDayTitle);

    if (isCraftFormat) {
      const dayData = parseCraftFormat(text);
      return { type: "craft", dayData };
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
      }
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

      return {
        name: dayData.name || "Day",
        warmup: warmup.length > 0 ? warmup : undefined,
        cooldown: cooldown.length > 0 ? cooldown : undefined,
        blocks,
      };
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
          await addDoc(collection(db, "workoutLogs"), logDoc);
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
          await addDoc(collection(db, "programs"), programDoc);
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

  // ---- Render block preview ----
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
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div style={S.sectionTitle}>IMPORT WORKOUTS</div>
        <div style={S.sectionSub}>IMPORT FROM PDF, LINK, OR PASTE FROM SPREADSHEETS</div>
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
          {hasCraftPreview && renderBlockPreview(currentFile.dayData)}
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

