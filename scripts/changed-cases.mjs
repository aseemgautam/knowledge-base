import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const SPEC_DIR = "e2e"
const DOC_DIR = "docs/tests"
const CONFIG_FILE = "playwright.config.js"

const TEST_START = /^(\s*)test\(\s*['"`]([A-Z]+-\d+):/
const DOC_ROW = /^\|\s*([A-Z]+-\d+)\s*\|/

// A test ends at the first later line that closes it at the same indent. A test whose end can't be
// found is left out, so a change in it counts as outside any test and flags the whole file.
export function caseRanges(specText) {
    const lines = specText.split("\n")
    const ranges = []
    lines.forEach((line, index) => {
        const start = TEST_START.exec(line)
        if (!start) return
        const closing = `${start[1]}});`
        const endIndex = lines.findIndex((later, i) => i > index && later.trimEnd() === closing)
        if (endIndex !== -1) ranges.push({ id: start[2], start: index + 1, end: endIndex + 1 })
    })
    return ranges
}

// Reads `git diff -U0` and returns the changed lines of the new file as { start, count }.
export function parseHunks(diffText) {
    const hunks = []
    for (const match of diffText.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
        hunks.push({ start: Number(match[1]), count: match[2] === undefined ? 1 : Number(match[2]) })
    }
    return hunks
}

export function casesTouched(ranges, hunks) {
    const ids = new Set()
    let outside = false
    const rangeAt = (line) => ranges.find((range) => range.start <= line && line <= range.end)
    for (const { start, count } of hunks) {
        // With count 0 lines were only deleted, and start is the line before the gap.
        const lines = count === 0 ? [start, start + 1] : Array.from({ length: count }, (_, i) => start + i)
        const owners = lines.map(rangeAt)
        if (count === 0 && owners[0] !== owners[1]) outside = true
        for (const owner of owners) {
            if (owner) ids.add(owner.id)
            else outside = true
        }
    }
    return { ids, outside }
}

export function docCasesTouched(docText, hunks) {
    const lines = docText.split("\n")
    const ids = new Set()
    for (const { start, count } of hunks) {
        for (let line = start; line < start + count; line++) {
            const row = DOC_ROW.exec(lines[line - 1] ?? "")
            if (row) ids.add(row[1])
        }
    }
    return ids
}

// Returns a Map of case id to the reason it needs checking again.
export function staleCases({ sharedChanged, specs, docs }) {
    const stale = new Map()
    const mark = (id, reason) => {
        if (!stale.has(id)) stale.set(id, reason)
    }
    for (const spec of specs) {
        const ranges = caseRanges(spec.text)
        const { ids, outside } = casesTouched(ranges, spec.hunks)
        for (const { id } of ranges) {
            if (sharedChanged) mark(id, "the config, a setup file or a helper changed")
            else if (outside) mark(id, `code outside a test changed in ${spec.name}`)
            else if (ids.has(id)) mark(id, `its test changed in ${spec.name}`)
        }
    }
    for (const doc of docs) {
        for (const id of docCasesTouched(doc.text, doc.hunks)) mark(id, `its row changed in ${doc.name}`)
    }
    return stale
}

function git(...args) {
    return execFileSync("git", args, { encoding: "utf8" })
}

const lines = (text) => text.split("\n").filter(Boolean)

function filesIn(dir, suffix) {
    return readdirSync(dir, { recursive: true }).map((name) => join(dir, name)).filter((path) => path.endsWith(suffix))
}

function readChanges(base) {
    const tracked = lines(git("diff", "--name-only", base))
    // `git diff` leaves out files that are not tracked yet, such as a new spec.
    const untracked = lines(git("ls-files", "--others", "--exclude-standard"))
    const hunksOf = (path, text) => {
        if (untracked.includes(path)) return [{ start: 1, count: text.split("\n").length }]
        if (!tracked.includes(path)) return []
        return parseHunks(git("diff", "-U0", "-w", "--ignore-blank-lines", base, "--", path))
    }
    const load = (path) => {
        const text = readFileSync(path, "utf8")
        return { name: path, text, hunks: hunksOf(path, text) }
    }
    const sharedChanged = [...tracked, ...untracked].some(
        (path) => path === CONFIG_FILE || (path.startsWith(`${SPEC_DIR}/`) && !path.endsWith(".spec.js")),
    )
    return {
        sharedChanged,
        specs: filesIn(SPEC_DIR, ".spec.js").map(load),
        docs: filesIn(DOC_DIR, ".tests.md").map(load),
    }
}

// Run from the project root on a branch. On `main` itself nothing differs from `main`, so every case skips.
if (import.meta.main) {
    const [id, base = "main"] = process.argv.slice(2)
    if (!id) {
        console.log("Usage: node scripts/changed-cases.mjs AL-30 [base-branch]")
        process.exitCode = 2
    } else {
        try {
            const changes = readChanges(base)
            const known = changes.specs.flatMap((spec) => caseRanges(spec.text)).some((range) => range.id === id)
            const stale = staleCases(changes)
            if (!known) console.log(`VERIFY: no test named ${id} was found`)
            else if (stale.has(id)) console.log(`VERIFY: ${stale.get(id)}`)
            else console.log(`SKIP: ${id} is unchanged since ${base}`)
        } catch (error) {
            console.log(`VERIFY: could not compare with ${base} (${error.message.split("\n")[0]})`)
        }
    }
}
