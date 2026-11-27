import assert from "node:assert/strict"
import test from "node:test"

import { displayUrl, filterLinks, formatDate, isWebUrl, repoStats } from "../pocketbase/pb_public/js/utils.js"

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
