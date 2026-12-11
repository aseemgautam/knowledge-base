import assert from "node:assert/strict"
import { test } from "node:test"
import { caseRanges, casesTouched, docCasesTouched, parseHunks, staleCases } from "../scripts/changed-cases.mjs"

const spec = [
    "const { test } = require('@playwright/test');",          // 1
    "",                                                       // 2
    "test.describe('Group', () => {",                         // 3
    "  test.beforeEach(async ({ page }) => {",                // 4
    "    await page.goto('/');",                              // 5
    "  });",                                                  // 6
    "",                                                       // 7
    "  test('AL-30: first', async ({ page }) => {",           // 8
    "    await test.step('inner', async () => {",             // 9
    "    });",                                                // 10
    "    await page.click('a');",                             // 11
    "  });",                                                  // 12
    "",                                                       // 13
    "  test('AL-36: second', async ({ page }) => {",          // 14
    "    await page.click('b');",                             // 15
    "  });",                                                  // 16
    "});",                                                    // 17
].join("\n")

test("caseRanges finds where each named test starts and ends, even with a step inside", () => {
    assert.deepEqual(caseRanges(spec), [
        { id: "AL-30", start: 8, end: 12 },
        { id: "AL-36", start: 14, end: 16 },
    ])
})

test("caseRanges leaves out a test whose end can't be found", () => {
    assert.deepEqual(caseRanges("  test('AL-30: x', async () => {\n    await a()\n"), [])
})

test("parseHunks reads the new-file lines from a zero-context diff", () => {
    const diff = ["@@ -3 +3 @@", "-a", "+b", "@@ -10,2 +10,3 @@", "@@ -20,2 +21,0 @@"].join("\n")
    assert.deepEqual(parseHunks(diff), [
        { start: 3, count: 1 },
        { start: 10, count: 3 },
        { start: 21, count: 0 },
    ])
})

test("a change inside one test touches only that case", () => {
    const { ids, outside } = casesTouched(caseRanges(spec), [{ start: 15, count: 1 }])
    assert.deepEqual([...ids], ["AL-36"])
    assert.equal(outside, false)
})

test("a change inside a step belongs to the test around it", () => {
    const { ids, outside } = casesTouched(caseRanges(spec), [{ start: 9, count: 2 }])
    assert.deepEqual([...ids], ["AL-30"])
    assert.equal(outside, false)
})

test("a change outside every test is flagged as outside", () => {
    for (const start of [1, 5, 13, 17]) {
        assert.equal(casesTouched(caseRanges(spec), [{ start, count: 1 }]).outside, true, `line ${start}`)
    }
})

test("deleting a line inside a test touches that case, and deleting between tests is outside", () => {
    assert.deepEqual([...casesTouched(caseRanges(spec), [{ start: 10, count: 0 }]).ids], ["AL-30"])
    assert.equal(casesTouched(caseRanges(spec), [{ start: 12, count: 0 }]).outside, true)
})

test("a new test lands on its own case", () => {
    const added = spec.replace("  test('AL-36", "  test('AL-37: new', async () => {\n  });\n\n  test('AL-36")
    const { ids, outside } = casesTouched(caseRanges(added), [{ start: 14, count: 2 }])
    assert.deepEqual([...ids], ["AL-37"])
    assert.equal(outside, false)
})

const doc = ["# Title", "", "| ID | Level |", "|---|---|", "| AL-30 | Browser |", "| AL-31 | Unit |"].join("\n")

test("a changed table row touches its case, and text outside the rows touches none", () => {
    assert.deepEqual([...docCasesTouched(doc, [{ start: 6, count: 1 }])], ["AL-31"])
    assert.deepEqual([...docCasesTouched(doc, [{ start: 1, count: 4 }])], [])
})

test("staleCases says which cases need checking, and why", () => {
    const base = { sharedChanged: false, specs: [{ name: "a.spec.js", text: spec, hunks: [] }], docs: [] }
    assert.equal(staleCases(base).size, 0)

    const oneTest = { ...base, specs: [{ ...base.specs[0], hunks: [{ start: 15, count: 1 }] }] }
    assert.deepEqual([...staleCases(oneTest).keys()], ["AL-36"])

    const outside = { ...base, specs: [{ ...base.specs[0], hunks: [{ start: 5, count: 1 }] }] }
    assert.deepEqual([...staleCases(outside).keys()], ["AL-30", "AL-36"])

    assert.deepEqual([...staleCases({ ...base, sharedChanged: true }).keys()], ["AL-30", "AL-36"])

    const row = { ...base, docs: [{ name: "d.md", text: doc, hunks: [{ start: 5, count: 1 }] }] }
    assert.deepEqual([...staleCases(row).keys()], ["AL-30"])
})
