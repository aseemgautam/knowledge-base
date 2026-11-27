// Pure functions only: these are also tested in Node.

const NO_DATA = "–"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const WARNINGS = {
    not_found: "Repo not found on GitHub",
    error: "Couldn't update stats",
}

// Only a URL that passes this may become an href. The "//" matters: a browser reads
// "http:page" as a path on the current site.
export function isWebUrl(value) {
    if (!/^https?:\/\//i.test(value)) return false
    try {
        new URL(value)
        return true
    } catch {
        return false
    }
}

// "https://" is left out as noise. "http://" stays, because it is worth noticing.
export function displayUrl(url) {
    return url.replace(/^https:\/\//i, "")
}

// PocketBase sends dates as "2026-11-12 10:00:00.000Z". The day is shown in UTC.
export function formatDate(value) {
    const date = new Date(value.replace(" ", "T"))
    if (Number.isNaN(date.getTime())) return NO_DATA
    return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

// What a repo's card and details panel show for each stats status.
export function repoStats({ stars, latest_release_at: releasedAt, stats_status: status }) {
    const warning = WARNINGS[status] ?? ""
    // PocketBase stores an unset number as 0, so the status says whether the numbers are real.
    // After a failed lookup, they are real only if an earlier run saved some.
    const known = status === "ok" || status === "no_releases" || (warning !== "" && (stars > 0 || Boolean(releasedAt)))

    const count = known ? stars.toLocaleString("en-GB") : NO_DATA
    const noun = known && stars === 1 ? "star" : "stars"
    const date = known && releasedAt ? formatDate(releasedAt) : NO_DATA

    return {
        stars: `${count} ${noun}`,
        release: status === "no_releases" ? "No releases" : `Latest release: ${date}`,
        warning,
    }
}

// The server has the full rules and tidies the address. These catch the common mistakes first.
const URL_MESSAGES = {
    validation_not_https: "Enter a full address starting with https://.",
    validation_invalid_url: "That address isn't valid.",
    validation_url_has_password: "Remove the user name and password from the address.",
    validation_not_unique: "This link is already saved.",
}

function urlProblemCode(address) {
    if (!/^https:\/\//i.test(address)) return "validation_not_https"
    if (/[\s\\]/.test(address)) return "validation_invalid_url"
    try {
        const { username, password } = new URL(address)
        return username || password ? "validation_url_has_password" : ""
    } catch {
        return "validation_invalid_url"
    }
}

// The first thing wrong with a new link, as { field, message }, or null. Values arrive trimmed.
export function newLinkProblem({ url, title, summary }) {
    const code = urlProblemCode(url)
    if (code) return { field: "url", message: URL_MESSAGES[code] }
    if (!title) return { field: "title", message: "Enter a title." }
    if (!summary) return { field: "summary", message: "Enter a summary." }
    return null
}

// What to say when the server did not save or remove a link, and which field is at fault, if any.
export function failureProblem(error, fallback) {
    if (error.status === 0) return { field: "", message: "Can't reach the server." }
    const message = URL_MESSAGES[error.response?.data?.url?.code]
    return message ? { field: "url", message } : { field: "", message: fallback }
}

// An empty search matches everything. "all" is every category.
export function filterLinks(links, categoryId, search) {
    const query = search.trim().toLowerCase()
    return links.filter((link) =>
        (categoryId === "all" || link.category === categoryId) &&
        (link.title.toLowerCase().includes(query) || displayUrl(link.url).toLowerCase().includes(query)))
}
