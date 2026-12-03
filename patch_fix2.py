import os

pd_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/ProgramDesigner.jsx")
with open(pd_path, 'r') as f:
    pd = f.read()

changes = 0

# Fix 1: Replace exercise name input in TrainingBlock (line 275)
old = '''            <input value={ex.name} onChange={e => onUpdate("name", e.target.value)} placeholder="Exercise name"
              style={{ ...S.input, flex: 1, padding: "5px 8px" }} />'''
new = '''            <ExerciseInput value={ex.name} onChange={v => onUpdate("name", v)} placeholder="Exercise name"
              allExercises={allExercises} style={{ flex: 1, padding: "5px 8px" }} />'''
if old in pd:
    pd = pd.replace(old, new, 1)
    changes += 1
    print("OK: Replaced exercise input in TrainingBlock")
else:
    print("SKIP: exercise input not found")

# Fix 2: Pass allExercises to DayEditor render (line 813)
old2 = '''        <DayEditor key={day.id} day={day} dayIdx={dayIdx}
          onUpdate={(field,value)=>updateDay(day.id,field,value)}
          onRemove={()=>removeDay(day.id)}
        />'''
new2 = '''        <DayEditor key={day.id} day={day} dayIdx={dayIdx}
          onUpdate={(field,value)=>updateDay(day.id,field,value)}
          onRemove={()=>removeDay(day.id)}
          allExercises={allExercises}
        />'''
if old2 in pd:
    pd = pd.replace(old2, new2, 1)
    changes += 1
    print("OK: Pass allExercises to DayEditor")
else:
    print("SKIP: DayEditor render not found")

# Fix 3: Need useRef import for ExerciseInput
if 'useRef' not in pd.split('export default')[0]:
    old_imp = 'import { useState, useEffect } from "react";'
    new_imp = 'import { useState, useEffect, useRef } from "react";'
    if old_imp in pd:
        pd = pd.replace(old_imp, new_imp, 1)
        changes += 1
        print("OK: Added useRef import")
    else:
        # Maybe already has useRef
        print("SKIP: import line not found")
else:
    print("SKIP: useRef already present")

with open(pd_path, 'w') as f:
    f.write(pd)

print(f"\n{changes} changes applied")
