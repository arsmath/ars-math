"""Быстрые проверки на Windows/Linux/macOS: python qa/run-local.py."""
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
commands = [[sys.executable, "build.py"]] + [
    ["node", name] for name in (
        "qa/release-syntax.test.js", "qa/worker.test.mjs", "qa/worker-storage.test.mjs", "qa/admin.test.mjs", "qa/gens.test.js",
        "qa/dialogs.test.js", "qa/sync-runtime.test.js", "qa/counters.test.js", "qa/state.test.js", "qa/drafts.test.js", "qa/cloud-capacity.test.js", "qa/solutions.test.js", "qa/discovery.test.js", "qa/error-coach.test.js", "qa/visual-runtime.test.js", "qa/glass-runtime.test.js", "qa/hero-graph.test.js", "qa/review.test.js", "qa/tide.test.js", "qa/cube-view.test.js", "qa/atelier.test.js", "qa/practice.test.js", "qa/prep.test.js", "qa/insights.test.js", "qa/detail.test.js", "qa/launch.test.js",
    )
] + [[sys.executable, 'qa/bank-extension.test.py'], [sys.executable, 'qa/diagram-audit.py']]
for command in commands:
    result = subprocess.run(command, cwd=root)
    if result.returncode:
        sys.exit(result.returncode)
print("All local checks passed. Real Telegram and browser E2E checks are separate.")
