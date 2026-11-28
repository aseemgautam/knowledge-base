// The rules for fetching GitHub stats. The network, database and clock are passed in, so Node can
// test all of it. PocketBase hooks load this with require().

const { readLinkUrl } = require("./link_url.js")

const BATCH_SIZE = 50
const DUE_AFTER_MS = 48 * 60 * 60 * 1000
const COOLDOWN_MS = 60 * 1000
const RETRY_PAUSE_MS = 2000

const FAILURES = {
    unreachable: "Couldn't reach GitHub. Try again later.",
    rejected: "GitHub rejected the token.",
    limit: "GitHub's limit is reached. Try again later.",
}

// Never fetched, or not for 48 hours. The web app counts due repos by the same rule.
function isDue(statsUpdatedAt, now) {
    const last = Date.parse(statsUpdatedAt.replace(" ", "T"))
    return Number.isNaN(last) || now - last > DUE_AFTER_MS
}

// How long until another refresh may start, after one that started at startedAt (if any).
function secondsToWait(startedAt, now) {
    const left = startedAt ? startedAt + COOLDOWN_MS - now : 0
    return left > 0 ? Math.ceil(left / 1000) : 0
}

// The { owner, name } a saved repo address names, or null.
function repoOf(address) {
    const { url, kind } = readLinkUrl(address)
    if (kind !== "github") return null
    const [owner, name] = url.split("/").slice(3)
    return { owner, name }
}

// One request for many repos, answered under the names r0, r1 and so on. Owners and names travel
// as variables, never as part of the query text.
function buildQuery(repos) {
    const declared = []
    const variables = {}
    const fields = repos.map(({ owner, name }, i) => {
        declared.push(`$o${i}: String!`, `$n${i}: String!`)
        variables[`o${i}`] = owner
        variables[`n${i}`] = name
        return `r${i}: repository(owner: $o${i}, name: $n${i}) { stargazerCount latestRelease { publishedAt } }`
    })
    return { query: `query(${declared.join(", ")}) { ${fields.join(" ")} }`, variables }
}

// Why a whole request failed, as a key of FAILURES. Empty if GitHub answered it.
function failureOf({ status, headers, json }) {
    const header = (name) => (headers && headers[name] ? headers[name][0] : undefined)
    const errors = (json && json.errors) || []
    const answered = status === 200 && Boolean(json && json.data)
    // GitHub reports its limits in several ways.
    const limited = status === 429 ||
        errors.some((error) => error.type === "RATE_LIMITED") ||
        (!answered && /rate limit/i.test((json && json.message) || (errors[0] && errors[0].message) || "")) ||
        (!answered && header("X-Ratelimit-Remaining") === "0") ||
        (status === 403 && header("Retry-After") !== undefined)

    if (limited) return "limit"
    if (status === 401 || status === 403) return "rejected"
    return answered ? "" : "unreachable"
}

// What to save for one repo of an answered request.
function statsFrom(json, alias, savedAt) {
    const errors = (json.errors || []).filter((error) => error.path && error.path[0] === alias)
    const repo = json.data[alias]

    // The old numbers stay.
    if (!repo && errors.some((error) => error.type === "NOT_FOUND")) {
        return { stats_status: "not_found", stats_updated_at: savedAt }
    }
    // No time is saved, so the repo stays due and the next refresh tries it again.
    if (!repo || errors.length > 0) return { stats_status: "error" }

    const releasedAt = (repo.latestRelease && repo.latestRelease.publishedAt) || ""
    return {
        stars: repo.stargazerCount,
        latest_release_at: releasedAt,
        stats_status: releasedAt ? "ok" : "no_releases",
        stats_updated_at: savedAt,
    }
}

// Fetches stats for every link that is due, one batch at a time, and returns what happened.
//   links: [{ id, title, url, stats_updated_at }] for GitHub repos
//   send(payload): GitHub's reply as { status, headers, json }. Throws if it cannot be reached.
//   save(link, fields): false if the link has since been removed or changed
//   pause(milliseconds), now(): milliseconds since 1970
function refreshLinks(links, { send, save, pause, now }) {
    const due = links.filter((link) => isDue(link.stats_updated_at, now()))
    const summary = {
        due: due.length, updated: 0, no_releases: 0, not_found: 0, errors: 0, not_found_titles: [], message: "",
    }
    const counted = { ok: "updated", no_releases: "no_releases", not_found: "not_found", error: "errors" }

    const store = (link, fields) => {
        try {
            if (!save(link, fields)) return
        } catch (error) {
            summary.errors++
            return
        }
        summary[counted[fields.stats_status]]++
        if (fields.stats_status === "not_found") summary.not_found_titles.push(link.title)
    }

    const request = (batch) => {
        let reply
        try {
            reply = send(buildQuery(batch))
        } catch (error) {
            return { failure: "unreachable" }
        }
        return { failure: failureOf(reply), json: reply.json }
    }

    const repos = []
    for (const link of due) {
        const repo = repoOf(link.url)
        if (repo) repos.push({ link, owner: repo.owner, name: repo.name })
        else store(link, { stats_status: "error" })
    }

    for (let start = 0; start < repos.length; start += BATCH_SIZE) {
        const batch = repos.slice(start, start + BATCH_SIZE)
        let answer = request(batch)
        if (answer.failure) {
            pause(RETRY_PAUSE_MS)
            answer = request(batch)
        }

        // A failed request changes nothing, so its repos stay due.
        if (answer.failure) {
            summary.message = FAILURES[answer.failure]
            // A bad token or a reached limit would fail the remaining batches too.
            if (answer.failure !== "unreachable") {
                summary.errors += repos.length - start
                break
            }
            summary.errors += batch.length
            continue
        }

        const savedAt = new Date(now()).toISOString()
        batch.forEach(({ link }, i) => store(link, statsFrom(answer.json, `r${i}`, savedAt)))
    }

    return summary
}

module.exports = { buildQuery, isDue, refreshLinks, repoOf, secondsToWait }
