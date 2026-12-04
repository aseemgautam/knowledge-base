---
description: Run one browser test case and verify the result
argument-hint: AL-30
---

Use the playwright-verifier agent on case $ARGUMENTS. It must run
`E2E_LABEL=$ARGUMENTS npm run e2e:evidence -- -g "$ARGUMENTS"` once, then verify the result
whether the test passed or failed. Report only on that case, and give the path of the new folder in `e2e-reports/`.

When the agent has finished, save its full report, unchanged, as `verdict.md` in that new `e2e-reports/` folder. The agent stays read-only: you write the file. Then give the file's path.