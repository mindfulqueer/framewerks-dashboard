#!/usr/bin/env python3
"""Replace the ImportTab component in App.jsx with the upgraded version."""
import sys, os

app_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/src/App.jsx")
new_path = os.path.expanduser("~/mnt/Desktop/framewerks-dashboard/new_import_tab.js")

with open(app_path, 'r', encoding='utf-8') as f:
    content = f.read()

with open(new_path, 'r', encoding='utf-8') as f:
    new_component = f.read()

start_marker = '// --- Import Tab ----------------------------------------------------------------'
end_marker = '// ─── Main App'

start_idx = content.find(start_marker)
end_idx = content.find(end_marker)

if start_idx == -1:
    print("ERROR: Could not find ImportTab start marker")
    sys.exit(1)
if end_idx == -1:
    print("ERROR: Could not find Main App marker")
    sys.exit(1)

new_content = content[:start_idx] + new_component + "\n" + content[end_idx:]

with open(app_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print(f"SUCCESS: Replaced ImportTab ({end_idx - start_idx} chars old -> {len(new_component)} chars new)")
print(f"Total file size: {len(new_content)} chars")
