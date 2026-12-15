---
description: Run one Playwright test case (UI or API) and verify the result
argument-hint: AL-30
---

Run case $ARGUMENTS from the project root, once:

`E2E_LABEL=$ARGUMENTS npm run e2e:evidence -- -g "$ARGUMENTS"`

Then find the folder it created: `ls -t e2e-reports | head -1`.

Decide whether to call the playwright-verifier agent:

- If the test failed, call it.
- If it passed, run `node scripts/changed-cases.mjs $ARGUMENTS`. The first word of its output is the
  answer. If it says `VERIFY`, call the agent. If it says `SKIP`, don't, because the test and its
  documented case are unchanged since `main`. Playwright has already checked the result.

When you call the agent, give it the case number and the folder. Don't ask it to run the test.

Save a `verdict.md` in that folder. If the agent ran, save its full report unchanged. The agent
stays read-only: you write the file. If it was skipped, write one line saying so, with the script's
output and the test result. Then give the file's path and the verdict.
