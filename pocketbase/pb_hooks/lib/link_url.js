// Pure functions only: PocketBase hooks load this with require(), and Node tests it.
// PocketBase's script engine has no URL parser, so the address is taken apart here.

const PROBLEMS = {
    notHttps: { code: "validation_not_https", message: "Enter a full address starting with https://." },
    invalid: { code: "validation_invalid_url", message: "That address isn't valid." },
    password: { code: "validation_url_has_password", message: "Remove the user name and password from the address." },
}

// GitHub's own pages that look like owner/repo.
const NOT_OWNERS = new Set([
    "about", "account", "apps", "collections", "contact", "customer-stories", "enterprise", "events", "explore",
    "features", "login", "marketplace", "new", "notifications", "organizations", "orgs", "pricing", "readme",
    "resources", "search", "security", "sessions", "settings", "site", "solutions", "sponsors", "stars", "team",
    "topics", "trending", "users",
])

// A GitHub address that names a repo exactly, as { owner, name }. Otherwise null.
function repoFrom(host, path) {
    if (host !== "github.com" && host !== "www.github.com") return null

    const parts = path.split("/").slice(1)
    if (parts.length !== 2) return null

    const owner = parts[0]
    const name = parts[1].replace(/\.git$/i, "")
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(owner) || NOT_OWNERS.has(owner.toLowerCase())) return null
    if (!/^[a-z0-9._-]+$/i.test(name) || name === "." || name === "..") return null

    return { owner, name }
}

// Returns { url, kind } with the address tidied, so that one page has one spelling.
// Returns { problem: { code, message } } if the address cannot be saved.
function readLinkUrl(value) {
    const address = value.trim()
    if (!/^https:\/\//i.test(address)) return { problem: PROBLEMS.notHttps }
    // A browser reads "\" as "/", which can change which site an address names.
    if (/[\s\\\u0000-\u001f\u007f]/.test(address)) return { problem: PROBLEMS.invalid }

    const [, authority, rawPath, tail] = address.slice("https://".length).match(/^([^/?#]*)([^?#]*)(.*)$/)
    if (authority.includes("@")) return { problem: PROBLEMS.password }

    const parts = authority.match(/^(\[[0-9a-f:.]+\]|[^:[\]]+)(?::(\d*))?$/i)
    if (!parts || Number(parts[2] || 0) > 65535) return { problem: PROBLEMS.invalid }

    const host = parts[1].toLowerCase()
    const port = parts[2] && Number(parts[2]) !== 443 ? `:${Number(parts[2])}` : ""
    const path = rawPath.replace(/\/+$/, "") || "/"

    const repo = port ? null : repoFrom(host, path)
    if (repo) return { url: `https://github.com/${repo.owner}/${repo.name}`, kind: "github" }

    return { url: `https://${host}${port}${path}${tail}`, kind: "web" }
}

module.exports = { readLinkUrl }
