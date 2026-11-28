import assert from "node:assert/strict"
import { test } from "node:test"
import github from "../pocketbase/pb_hooks/lib/github.js"

const { buildQuery, isDue, refreshLinks, repoOf, secondsToWait } = github

const NOW = Date.parse("2026-11-28T12:00:00Z")
const HOUR = 60 * 60 * 1000
const ago = (milliseconds) => new Date(NOW - milliseconds).toISOString().replace("T", " ")
const DATE = "2026-11-12T10:00:00Z"

const link = (name, extra) =>
    ({ id: name, title: name, url: `https://github.com/owner/${name}`, stats_updated_at: "", ...extra })
const found = (stars, releasedAt) =>
    ({ stargazerCount: stars, latestRelease: releasedAt ? { publishedAt: releasedAt } : null })
const answered = (data, errors) => ({ status: 200, headers: {}, json: { data, errors } })

// Runs a refresh against a list of replies, used in turn. An Error is thrown instead of returned.
function run(links, replies, { save = () => true } = {}) {
    const sent = []
    const saved = {}
    const pauses = []
    const summary = refreshLinks(links, {
        send(payload) {
            sent.push(payload)
            const reply = replies[Math.min(sent.length, replies.length) - 1]
            if (reply instanceof Error) throw reply
            return typeof reply === "function" ? reply(payload) : reply
        },
        save(target, fields) {
            const kept = save(target, fields)
            if (kept) saved[target.id] = fields
            return kept
        },
        pause: (milliseconds) => pauses.push(milliseconds),
        now: () => NOW,
    })
    return { summary, sent, saved, pauses }
}

const many = (count) => Array.from({ length: count }, (_, i) => link(`repo${i}`))
// Answers every repo that was asked for.
const answerAll = (payload) => answered(Object.fromEntries(
    Object.keys(payload.variables).filter((key) => key.startsWith("n"))
        .map((key) => [`r${key.slice(1)}`, found(1, DATE)])))

test("isDue after 48 hours, or if never fetched", () => {
    assert.equal(isDue("", NOW), true)
    assert.equal(isDue(ago(HOUR), NOW), false)
    assert.equal(isDue(ago(48 * HOUR), NOW), false)
    assert.equal(isDue(ago(48 * HOUR + 1), NOW), true)
})

test("secondsToWait counts down from 60 seconds", () => {
    assert.equal(secondsToWait(undefined, NOW), 0)
    assert.equal(secondsToWait(NOW, NOW), 60)
    assert.equal(secondsToWait(NOW - 19500, NOW), 41)
    assert.equal(secondsToWait(NOW - 60000, NOW), 0)
})

test("repoOf reads the owner and name of a repo", () => {
    assert.deepEqual(repoOf("https://github.com/vercel/next.js"), { owner: "vercel", name: "next.js" })
    assert.deepEqual(repoOf("https://www.github.com/Owner/Repo.git/"), { owner: "Owner", name: "Repo" })
    assert.equal(repoOf("https://github.com/owner"), null)
    assert.equal(repoOf("https://example.com/owner/repo"), null)
    assert.equal(repoOf("http://github.com/owner/repo"), null)
})

test("buildQuery asks for each repo under its own name, through variables", () => {
    const { query, variables } = buildQuery([{ owner: "a", name: "one" }, { owner: "b", name: "two" }])
    assert.deepEqual(variables, { o0: "a", n0: "one", o1: "b", n1: "two" })
    assert.match(query, /^query\(\$o0: String!, \$n0: String!, \$o1: String!, \$n1: String!\) \{ r0: repository/)
    assert.match(query, /r1: repository\(owner: \$o1, name: \$n1\) \{ stargazerCount latestRelease \{ publishedAt \} \}/)
    assert.doesNotMatch(query, /one|two|isArchived/)
})

test("only repos that are due are asked for", () => {
    const links = [link("new"), link("fresh", { stats_updated_at: ago(HOUR) }),
        link("stale", { stats_updated_at: ago(49 * HOUR) })]
    const { summary, sent, saved } = run(links, [answerAll])
    assert.deepEqual(sent[0].variables, { o0: "owner", n0: "new", o1: "owner", n1: "stale" })
    assert.deepEqual(Object.keys(saved), ["new", "stale"])
    assert.equal(summary.due, 2)
    assert.equal(summary.updated, 2)
})

test("nothing due means no request", () => {
    const { summary, sent } = run([link("fresh", { stats_updated_at: ago(HOUR) })], [answerAll])
    assert.equal(sent.length, 0)
    assert.equal(summary.due, 0)
})

test("each kind of answer is saved as agreed", () => {
    const errors = [
        { type: "NOT_FOUND", path: ["r2"], message: "Could not resolve to a Repository" },
        { type: "FORBIDDEN", path: ["r3"], message: "Access blocked" },
        { type: "SERVICE_UNAVAILABLE", path: ["r4", "latestRelease"], message: "Timed out" },
    ]
    const data = { r0: found(1234, DATE), r1: found(5), r2: null, r3: null, r4: found(9) }
    const links = ["released", "unreleased", "missing", "blocked", "partial"].map((name) => link(name))
    const { summary, saved, sent } = run(links, [answered(data, errors)])
    const savedAt = "2026-11-28T12:00:00.000Z"

    assert.equal(sent.length, 1)
    assert.deepEqual(saved.released,
        { stars: 1234, latest_release_at: DATE, stats_status: "ok", stats_updated_at: savedAt })
    assert.deepEqual(saved.unreleased,
        { stars: 5, latest_release_at: "", stats_status: "no_releases", stats_updated_at: savedAt })
    // No numbers in these, so the old ones stay.
    assert.deepEqual(saved.missing, { stats_status: "not_found", stats_updated_at: savedAt })
    assert.deepEqual(saved.blocked, { stats_status: "error" })
    assert.deepEqual(saved.partial, { stats_status: "error" })
    assert.deepEqual(summary, {
        due: 5, updated: 1, no_releases: 1, not_found: 1, errors: 2, not_found_titles: ["missing"], message: "",
    })
})

test("a repo missing from the answer is an error", () => {
    const { saved } = run([link("lost")], [answered({ r0: null })])
    assert.deepEqual(saved.lost, { stats_status: "error" })
})

test("a failed request is retried once after a pause, then changes nothing", () => {
    const { summary, sent, saved, pauses } = run(many(2), [new Error("offline")])
    assert.equal(sent.length, 2)
    assert.deepEqual(pauses, [2000])
    assert.deepEqual(saved, {})
    assert.equal(summary.errors, 2)
    assert.equal(summary.message, "Couldn't reach GitHub. Try again later.")
})

test("a retry that works leaves no error", () => {
    const { summary, sent } = run(many(1), [new Error("offline"), answerAll])
    assert.equal(sent.length, 2)
    assert.equal(summary.updated, 1)
    assert.equal(summary.errors, 0)
    assert.equal(summary.message, "")
})

test("each way a request fails is explained", () => {
    const message = (reply) => run(many(1), [reply]).summary.message
    const rejected = "GitHub rejected the token."
    const limit = "GitHub's limit is reached. Try again later."
    const unreachable = "Couldn't reach GitHub. Try again later."

    assert.equal(message({ status: 401, headers: {}, json: { message: "Bad credentials" } }), rejected)
    assert.equal(message({ status: 403, headers: {}, json: { message: "Forbidden" } }), rejected)
    assert.equal(message({ status: 429, headers: {}, json: null }), limit)
    assert.equal(message({ status: 403, headers: { "Retry-After": ["60"] }, json: null }), limit)
    assert.equal(message({ status: 403, headers: { "X-Ratelimit-Remaining": ["0"] }, json: null }), limit)
    assert.equal(message({ status: 403, headers: {}, json: { message: "You have exceeded a secondary rate limit." } }), limit)
    assert.equal(message({ status: 200, headers: { "X-Ratelimit-Remaining": ["0"] }, json: { errors: [{ message: "x" }] } }), limit)
    assert.equal(message(answered({ r0: null }, [{ type: "RATE_LIMITED", message: "x" }])), limit)
    assert.equal(message({ status: 502, headers: {}, json: null }), unreachable)
    assert.equal(message({ status: 200, headers: {}, json: null }), unreachable)
    assert.equal(message({ status: 200, headers: {}, json: { errors: [{ message: "Bad query" }] } }), unreachable)
})

test("the last request GitHub allows still counts", () => {
    const reply = { status: 200, headers: { "X-Ratelimit-Remaining": ["0"] }, json: { data: { r0: found(1) } } }
    assert.equal(run(many(1), [reply]).summary.no_releases, 1)
})

test("repos go 50 to a request", () => {
    const { sent, summary } = run(many(120), [answerAll])
    assert.deepEqual(sent.map((payload) => Object.keys(payload.variables).length / 2), [50, 50, 20])
    assert.equal(summary.updated, 120)
})

test("successful batches are kept when another cannot be reached", () => {
    const replies = [answerAll, new Error("offline"), new Error("offline"), answerAll]
    const { summary, saved } = run(many(120), replies)
    assert.equal(Object.keys(saved).length, 70)
    assert.equal(saved.repo50, undefined)
    assert.equal(summary.updated, 70)
    assert.equal(summary.errors, 50)
    assert.equal(summary.message, "Couldn't reach GitHub. Try again later.")
})

test("a bad token or a reached limit stops the run", () => {
    const { summary, sent } = run(many(120), [answerAll, { status: 401, headers: {}, json: null }])
    assert.equal(sent.length, 3)
    assert.equal(summary.updated, 50)
    assert.equal(summary.errors, 70)
})

test("a link removed during the run is not counted", () => {
    const { summary } = run(many(2), [answerAll], { save: (target) => target.id !== "repo0" })
    assert.equal(summary.updated, 1)
    assert.equal(summary.errors, 0)
})

test("a link that cannot be saved is counted, and the rest carry on", () => {
    const save = (target) => {
        if (target.id === "repo0") throw new Error("refused")
        return true
    }
    const { summary } = run(many(2), [answerAll], { save })
    assert.equal(summary.updated, 1)
    assert.equal(summary.errors, 1)
})

test("a saved address that names no repo is marked, not asked for", () => {
    const links = [link("old", { url: "http://github.com/owner/old" }), link("good")]
    const { summary, saved, sent } = run(links, [answerAll])
    assert.deepEqual(saved.old, { stats_status: "error" })
    assert.deepEqual(sent[0].variables, { o0: "owner", n0: "good" })
    assert.equal(summary.errors, 1)
    assert.equal(summary.updated, 1)
})
