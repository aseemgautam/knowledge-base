import assert from "node:assert/strict"
import { test } from "node:test"
import linkUrl from "../pocketbase/pb_hooks/lib/link_url.js"

const { readLinkUrl } = linkUrl

const tidied = (value) => readLinkUrl(value).url
const kindOf = (value) => readLinkUrl(value).kind
const problem = (value) => readLinkUrl(value).problem?.code

function eachSaves(pairs) {
    for (const [typed, saved] of pairs) assert.equal(tidied(typed), saved, typed)
}

test("spaces go, and https and the domain are lower-cased", () => {
    eachSaves([
        ["  https://example.com/a  ", "https://example.com/a"],
        ["HTTPS://Example.COM/Path/Page", "https://example.com/Path/Page"],
        ["https://[2001:DB8::1]/x", "https://[2001:db8::1]/x"],
    ])
})

test("the standard port is dropped and any other kept", () => {
    eachSaves([
        ["https://example.com:443/a", "https://example.com/a"],
        ["https://example.com:/a", "https://example.com/a"],
        ["https://localhost:8443/a", "https://localhost:8443/a"],
    ])
})

test("a bare domain ends with / and a longer path does not", () => {
    eachSaves([
        ["https://caveman.so", "https://caveman.so/"],
        ["https://caveman.so/", "https://caveman.so/"],
        ["https://caveman.so//", "https://caveman.so/"],
        ["https://example.com/docs/", "https://example.com/docs"],
        ["https://example.com/docs//", "https://example.com/docs"],
        ["https://example.com?q=1", "https://example.com/?q=1"],
        ["https://example.com/docs/?q=A#Top", "https://example.com/docs?q=A#Top"],
        ["https://example.com/a?next=/b/", "https://example.com/a?next=/b/"],
        ["https://example.com/#/route/", "https://example.com/#/route/"],
    ])
})

test("www and non-www stay different, and tidying twice changes nothing", () => {
    assert.equal(tidied("https://www.example.com/a"), "https://www.example.com/a")
    for (const value of ["https://Example.com:443/a/?q#f", "https://www.github.com/Owner/Repo.git"]) {
        assert.equal(tidied(tidied(value)), tidied(value))
    }
})

test("a GitHub repo is saved in one form, keeping its capitals", () => {
    for (const typed of [
        "https://github.com/DietrichGebert/ponytail",
        "https://www.GitHub.com/DietrichGebert/ponytail/",
        "https://github.com:443/DietrichGebert/ponytail.git",
        "https://github.com/DietrichGebert/ponytail?tab=readme-ov-file#install",
        "HTTPS://github.com/DietrichGebert/ponytail.GIT/",
    ]) {
        assert.deepEqual(readLinkUrl(typed), { url: "https://github.com/DietrichGebert/ponytail", kind: "github" })
    }
    assert.equal(kindOf("https://github.com/vercel/next.js"), "github")
    assert.equal(kindOf("https://github.com/owner/.github"), "github")
})

test("other GitHub pages are web pages and keep what follows ? and #", () => {
    eachSaves([
        ["https://github.com", "https://github.com/"],
        ["https://github.com/anthropics", "https://github.com/anthropics"],
        ["https://github.com/o/r/issues/1", "https://github.com/o/r/issues/1"],
        ["https://github.com/o/r/tree/main/", "https://github.com/o/r/tree/main"],
        ["https://www.github.com/topics/ai?page=2", "https://www.github.com/topics/ai?page=2"],
        ["https://gist.github.com/someone/abc123", "https://gist.github.com/someone/abc123"],
    ])
    for (const typed of [
        "https://github.com/anthropics",
        "https://github.com/orgs/anthropics",
        "https://github.com/Topics/ai",
        "https://github.com/sponsors/someone",
        "https://github.com/o/r/pulls",
        "https://github.com/o/..",
        "https://github.com/o/.git",
        "https://github.com//o/r",
        "https://github.com:8443/o/r",
        "https://github.com.example.com/o/r",
    ]) {
        assert.equal(kindOf(typed), "web", typed)
    }
})

test("only https is accepted", () => {
    for (const value of [
        "", "example.com", "http://example.com", "ftp://example.com", "javascript:alert(1)",
        "data:text/html,x", "https:page", "//example.com", "https:/example.com",
    ]) {
        assert.equal(problem(value), "validation_not_https", value)
    }
})

test("a user name or password in the address is refused", () => {
    assert.equal(problem("https://name:password@example.com/"), "validation_url_has_password")
    assert.equal(problem("https://name@example.com/"), "validation_url_has_password")
    assert.equal(problem("https://github.com@example.com/"), "validation_url_has_password")
    // An @ later in the address is ordinary.
    assert.equal(tidied("https://example.com/@someone?to=a@b.c"), "https://example.com/@someone?to=a@b.c")
})

test("addresses that cannot be read are refused", () => {
    for (const value of [
        "https://", "https:///path", "https://a b.com/", "https://example.com/a b", "https://example.com\\@other.com",
        "https://example.com:port/", "https://example.com:70000/", "https://[::1/", "https://exa\u0000mple.com/",
    ]) {
        assert.equal(problem(value), "validation_invalid_url", JSON.stringify(value))
    }
})
