import assert from "node:assert/strict"
import test from "node:test"

import github from "../pocketbase/pb_hooks/lib/github.js"
import {
    displayUrl, failureProblem, filterLinks, filterNotes, formatDate, isWebUrl, newLinkProblem, noteFailure, noteProblem,
    refreshFailure, refreshReport, repoStats, sameIds, signInMessage, statsSummary, tagCounts, tagProblem, tagUsedBy,
    timeAgo,
} from "../pocketbase/pb_public/js/utils.js"

test("isWebUrl accepts only http and https", () => {
    for (const url of ["http://example.com", "https://example.com/a?b=c#d", "HTTPS://EXAMPLE.COM"]) {
        assert.equal(isWebUrl(url), true, url)
    }
    for (const url of [
        "ftp://example.com", "javascript:alert(1)", "JavaScript:alert(1)", " javascript:alert(1)", "data:text/html,hi",
        "file:///etc/hosts", "mailto:a@example.com", "example.com", "/relative", "//example.com", "https://", "", undefined,
        "http:example.com", " https://example.com",
    ]) {
        assert.equal(isWebUrl(url), false, String(url))
    }
})

test("displayUrl hides https only", () => {
    assert.equal(displayUrl("https://github.com/a/b"), "github.com/a/b")
    assert.equal(displayUrl("HTTPS://example.com"), "example.com")
    assert.equal(displayUrl("http://example.com"), "http://example.com")
    assert.equal(displayUrl("https://example.com/?next=https://other.test"), "example.com/?next=https://other.test")
})

test("formatDate reads PocketBase dates as UTC days", () => {
    assert.equal(formatDate("2026-11-12 10:00:00.000Z"), "12 Nov 2026")
    assert.equal(formatDate("2026-09-01 23:59:59.999Z"), "1 Sep 2026")
    assert.equal(formatDate("2026-01-31T00:00:00Z"), "31 Jan 2026")
    assert.equal(formatDate("not a date"), "–")
})

const released = "2026-11-12 10:00:00.000Z"
const stats = (status, stars = 0, date = "") => repoStats({ stats_status: status, stars, latest_release_at: date })

test("repoStats shows dashes while there is no data", () => {
    for (const status of ["", "pending"]) {
        assert.deepEqual(stats(status), { stars: "– stars", release: "Latest release: –", warning: "" })
    }
})

test("repoStats formats stars and the release date", () => {
    assert.deepEqual(stats("ok", 1234, released), { stars: "1,234 stars", release: "Latest release: 12 Nov 2026", warning: "" })
    assert.equal(stats("ok", 1, released).stars, "1 star")
    assert.equal(stats("ok", 0, released).stars, "0 stars")
})

test("repoStats says when a repo has no releases", () => {
    assert.deepEqual(stats("no_releases", 5), { stars: "5 stars", release: "No releases", warning: "" })
    assert.equal(stats("no_releases", 0).stars, "0 stars")
})

test("repoStats keeps old numbers and warns after a failed lookup", () => {
    assert.deepEqual(stats("not_found", 20, released),
        { stars: "20 stars", release: "Latest release: 12 Nov 2026", warning: "Repo not found on GitHub" })
    assert.deepEqual(stats("error", 7),
        { stars: "7 stars", release: "Latest release: –", warning: "Couldn't update stats" })
    assert.equal(stats("not_found", 0, released).stars, "0 stars")
})

test("repoStats shows dashes after a failed lookup with nothing saved", () => {
    assert.deepEqual(stats("not_found"),
        { stars: "– stars", release: "Latest release: –", warning: "Repo not found on GitHub" })
})

const links = [
    { title: "ponytail", url: "https://github.com/DietrichGebert/ponytail", category: "skills" },
    { title: "Caveman", url: "https://caveman.so/", category: "other" },
    { title: "Old page", url: "http://example.com/old", category: "skills" },
]
const titles = (categoryId, search) => filterLinks(links, categoryId, search).map((link) => link.title)

test("filterLinks filters by category", () => {
    assert.deepEqual(titles("all", ""), ["ponytail", "Caveman", "Old page"])
    assert.deepEqual(titles("skills", ""), ["ponytail", "Old page"])
    assert.deepEqual(titles("missing", ""), [])
})

test("filterLinks searches title and shown URL, ignoring case", () => {
    assert.deepEqual(titles("all", "  CAVE "), ["Caveman"])
    assert.deepEqual(titles("all", "dietrich"), ["ponytail"])
    assert.deepEqual(titles("all", "http"), ["Old page"])
})

test("filterLinks searches within the category", () => {
    assert.deepEqual(titles("skills", "caveman"), [])
})

const newLink = (fields) => newLinkProblem({ url: "https://example.com/", title: "t", summary: "s", ...fields })

test("newLinkProblem accepts a complete https link", () => {
    assert.equal(newLink({}), null)
    assert.equal(newLink({ url: "HTTPS://Example.com/@someone" }), null)
})

test("newLinkProblem explains a bad address", () => {
    const message = (url) => newLink({ url }).message
    for (const url of ["", "example.com", "http://example.com", "javascript:alert(1)", "https:page"]) {
        assert.equal(message(url), "Enter a full address starting with https://.", url)
    }
    for (const url of ["https://", "https://a b.com", "https://example.com\\@other.com"]) {
        assert.equal(message(url), "That address isn't valid.", url)
    }
    assert.equal(message("https://name:password@example.com"), "Remove the user name and password from the address.")
    assert.equal(newLink({ url: "javascript:alert(1)" }).field, "url")
})

test("newLinkProblem names the first missing field", () => {
    assert.deepEqual(newLink({ title: "", summary: "" }), { field: "title", message: "Enter a title." })
    assert.deepEqual(newLink({ summary: "" }), { field: "summary", message: "Enter a summary." })
})

test("failureProblem explains why the server refused", () => {
    const refused = (code) => ({ status: 400, response: { data: { url: { code } } } })
    assert.deepEqual(failureProblem(refused("validation_not_unique"), "Failed."),
        { field: "url", message: "This link is already saved." })
    assert.deepEqual(failureProblem({ status: 0 }, "Failed."), { field: "", message: "Can't reach the server." })
    assert.deepEqual(failureProblem({ status: 500, response: {} }, "Failed."), { field: "", message: "Failed." })
    assert.deepEqual(failureProblem(refused("something_else"), "Failed."), { field: "", message: "Failed." })
})

const NOW = Date.parse("2026-11-28T12:00:00Z")
const HOUR = 60 * 60 * 1000
const repo = (hoursAgo) => ({
    kind: "github",
    stats_updated_at: hoursAgo === undefined ? "" : new Date(NOW - hoursAgo * HOUR).toISOString().replace("T", " "),
})

test("timeAgo counts in minutes, hours and days", () => {
    assert.equal(timeAgo(-5000), "just now")
    assert.equal(timeAgo(59 * 1000), "just now")
    assert.equal(timeAgo(60 * 1000), "1 minute ago")
    assert.equal(timeAgo(59 * 60 * 1000), "59 minutes ago")
    assert.equal(timeAgo(HOUR), "1 hour ago")
    assert.equal(timeAgo(47 * HOUR), "1 day ago")
    assert.equal(timeAgo(72 * HOUR), "3 days ago")
})

test("statsSummary shows the newest fetch and how many repos are due", () => {
    assert.equal(statsSummary([], NOW), "Last updated: never")
    assert.equal(statsSummary([repo()], NOW), "Last updated: never · 1 repo due")
    assert.equal(statsSummary([repo(3), repo(10)], NOW), "Last updated: 3 hours ago")
    assert.equal(statsSummary([repo(50), repo(3), repo()], NOW), "Last updated: 3 hours ago · 2 repos due")
    assert.equal(statsSummary([repo(48)], NOW), "Last updated: 2 days ago")
    assert.equal(statsSummary([repo(48.01)], NOW), "Last updated: 2 days ago · 1 repo due")
    assert.equal(statsSummary([{ kind: "web", stats_updated_at: "" }], NOW), "Last updated: never")
})

const summary = (fields) => ({ due: 3, errors: 0, message: "", not_found_titles: [], ...fields })

test("refreshReport lists only what needs saying", () => {
    assert.deepEqual(refreshReport(summary({})), [])
    assert.deepEqual(refreshReport(summary({ due: 0 })), ["All stats are up to date."])
    assert.deepEqual(refreshReport(summary({ errors: 1, not_found_titles: ["old", "gone"] })),
        ["Couldn't update 1 repo.", "Not found on GitHub: old, gone"])
    assert.deepEqual(refreshReport(summary({ errors: 2, message: "GitHub rejected the token." })),
        ["GitHub rejected the token.", "Couldn't update 2 repos."])
})

test("refreshFailure passes on why the server refused", () => {
    const refused = (status, message) => ({ status, response: { message } })
    assert.equal(refreshFailure(refused(429, "Wait 40 seconds before refreshing again.")),
        "Wait 40 seconds before refreshing again.")
    assert.equal(refreshFailure(refused(409, "A refresh is already running.")), "A refresh is already running.")
    assert.equal(refreshFailure({ status: 0 }), "Can't reach the server.")
    assert.equal(refreshFailure(refused(500, "Something internal.")), "Couldn't update the stats. Try again.")
})

test("signInMessage explains why the server did not sign in", () => {
    assert.equal(signInMessage({ status: 0 }), "Can't reach the server.")
    assert.equal(signInMessage({ status: 400 }), "Email or password is incorrect.")
    assert.equal(signInMessage({ status: 429 }), "Too many attempts. Wait a few seconds.")
    assert.equal(signInMessage({ status: 500 }), "Couldn't sign in. Try again.")
})

// The page counts the repos due for the button, and the server picks them for the run: one rule.
test("statsSummary and the server agree on which repos are due", () => {
    const now = Date.parse("2026-11-28T12:00:00Z")
    const hour = 60 * 60 * 1000
    const stamp = (age) => new Date(now - age).toISOString().replace("T", " ")
    for (const age of [47 * hour, 48 * hour, 48 * hour + 1, 100 * hour]) {
        const updated = stamp(age)
        const pageSaysDue = statsSummary([{ kind: "github", stats_updated_at: updated }], now).includes("due")
        assert.equal(pageSaysDue, github.isDue(updated, now), `${age / hour} hours`)
    }
    assert.equal(statsSummary([{ kind: "github", stats_updated_at: "" }], now).includes("1 repo due"), github.isDue("", now))
})

test("filterLinks filters by tag within the category", () => {
    const tagged = [
        { title: "Both", url: "https://a.test", category: "skills", tags: ["evals", "memory"] },
        { title: "One", url: "https://b.test", category: "skills", tags: ["evals"] },
        { title: "None", url: "https://c.test", category: "skills", tags: [] },
    ]
    const found = (tag) => filterLinks(tagged, "skills", "", tag).map((link) => link.title)
    assert.deepEqual(found("evals"), ["Both", "One"])
    assert.deepEqual(found("memory"), ["Both"])
    assert.deepEqual(found(""), ["Both", "One", "None"])
})

test("sameIds ignores the order", () => {
    assert.ok(sameIds(["a", "b"], ["b", "a"]))
    assert.ok(sameIds([], []))
    assert.ok(!sameIds(["a"], ["a", "b"]))
    assert.ok(!sameIds(["a", "b"], ["a", "c"]))
})

test("tagProblem explains why the server refused", () => {
    const taken = { status: 400, response: { data: { name: { code: "validation_not_unique" } } } }
    assert.equal(tagProblem(taken, "Failed."), "There is already a tag with that name. Names are shared by all categories.")
    assert.equal(tagProblem({ status: 0 }, "Failed."), "Can't reach the server.")
    assert.equal(tagProblem({ status: 500, response: {} }, "Failed."), "Failed.")
})

test("failureProblem says when a link's tags are from another category", () => {
    const refused = { status: 400, response: { data: { tags: { code: "validation_tag_category" } } } }
    assert.deepEqual(failureProblem(refused, "Failed."),
        { field: "", message: "This link is in another category now. Reload the page to choose its tags." })
})

const notes = [
    { title: "Compacting early", text: "Do it before the limit.", category: "skills", tags: ["evals"] },
    { title: "Other", text: "About Memory files", category: "skills", tags: [] },
    { title: "Elsewhere", text: "Compacting too", category: "orchestration", tags: ["evals"] },
]
const noteTitles = (...args) => filterNotes(notes, ...args).map((note) => note.title)

test("filterNotes searches the title and the text, ignoring case", () => {
    assert.deepEqual(noteTitles("all", "COMPACTING"), ["Compacting early", "Elsewhere"])
    assert.deepEqual(noteTitles("all", "memory"), ["Other"])
    assert.deepEqual(noteTitles("all", "   "), ["Compacting early", "Other", "Elsewhere"])
})

test("filterNotes filters by category and tag", () => {
    assert.deepEqual(noteTitles("skills", ""), ["Compacting early", "Other"])
    assert.deepEqual(noteTitles("skills", "", "evals"), ["Compacting early"])
    assert.deepEqual(noteTitles("all", "", "evals"), ["Compacting early", "Elsewhere"])
})

test("noteProblem reports the first thing wrong, in the order of the fields", () => {
    assert.deepEqual(noteProblem({ title: "", text: "", source: "" }), { field: "title", message: "Enter a title." })
    assert.deepEqual(noteProblem({ title: "T", text: "", source: "http://x" }), { field: "text", message: "Enter some text." })
    assert.deepEqual(noteProblem({ title: "T", text: "X", source: "http://example.com" }),
        { field: "source", message: "Enter a full address starting with https://." })
    assert.equal(noteProblem({ title: "T", text: "X", source: "" }), null)
    assert.equal(noteProblem({ title: "T", text: "X", source: "https://example.com/thread" }), null)
})

test("noteFailure explains why the server refused", () => {
    const refused = (data) => ({ status: 400, response: { data } })
    assert.deepEqual(noteFailure(refused({ source: { code: "validation_url_has_password" } }), "Failed."),
        { field: "source", message: "Remove the user name and password from the address." })
    assert.deepEqual(noteFailure(refused({ tags: { code: "validation_tag_category" } }), "Failed."),
        { field: "", message: "This note is in another category now. Reload the page to choose its tags." })
    assert.deepEqual(noteFailure({ status: 0 }, "Failed."), { field: "", message: "Can't reach the server." })
    assert.deepEqual(noteFailure(refused({}), "Failed."), { field: "", message: "Failed." })
})

test("tagCounts and tagUsedBy say how a tag is used", () => {
    assert.equal(tagCounts(0, 0), "0 links · 0 notes")
    assert.equal(tagCounts(1, 2), "1 link · 2 notes")
    assert.equal(tagUsedBy(0, 0), "")
    assert.equal(tagUsedBy(1, 0), "1 link")
    assert.equal(tagUsedBy(0, 2), "2 notes")
    assert.equal(tagUsedBy(3, 1), "3 links and 1 note")
})
