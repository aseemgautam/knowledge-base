// Pure functions only: these are also tested in Node.

const NO_DATA = "–"
const MINUTE = 60 * 1000
const DUE_AFTER = 48 * 60 * MINUTE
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

// PocketBase sends dates as "2026-11-12 10:00:00.000Z".
function readDate(value) {
    return new Date(value.replace(" ", "T"))
}

// The day is shown in UTC.
export function formatDate(value) {
    const date = readDate(value)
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
    const data = error.response?.data
    if (data?.tags?.code === "validation_tag_category") {
        return { field: "", message: "This link is in another category now. Reload the page to choose its tags." }
    }
    const message = URL_MESSAGES[data?.url?.code]
    return message ? { field: "url", message } : { field: "", message: fallback }
}

// The first thing wrong with a note, as { field, message }, or null. Values arrive trimmed. The
// source is optional, but if there is one it follows the rules for a link's address.
export function noteProblem({ title, text, source }) {
    if (!title) return { field: "title", message: "Enter a title." }
    if (!text) return { field: "text", message: "Enter some text." }
    const code = source ? urlProblemCode(source) : ""
    return code ? { field: "source", message: URL_MESSAGES[code] } : null
}

// What to say when the server did not save or remove a note, and which field is at fault, if any.
export function noteFailure(error, fallback) {
    if (error.status === 0) return { field: "", message: "Can't reach the server." }
    const data = error.response?.data
    if (data?.tags?.code === "validation_tag_category") {
        return { field: "", message: "This note is in another category now. Reload the page to choose its tags." }
    }
    const message = URL_MESSAGES[data?.source?.code]
    return message ? { field: "source", message } : { field: "", message: fallback }
}

// What to say when the server did not add, rename or delete a tag.
export function tagProblem(error, fallback) {
    if (error.status === 0) return "Can't reach the server."
    if (error.response?.data?.name?.code === "validation_not_unique") {
        return "There is already a tag with that name. Names are shared by all categories."
    }
    return fallback
}

// Whether two lists hold the same ids, in any order.
export function sameIds(a, b) {
    return a.length === b.length && a.every((id) => b.includes(id))
}

// What to say when the server did not sign the owner in.
export function signInMessage(error) {
    if (error.status === 0) return "Can't reach the server."
    if (error.status === 400) return "Email or password is incorrect."
    if (error.status === 429) return "Too many attempts. Wait a few seconds."
    return "Couldn't sign in. Try again."
}

function counted(count, noun) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`
}

export function timeAgo(milliseconds) {
    const minutes = Math.floor(milliseconds / MINUTE)
    // Also covers a server clock slightly ahead of this one.
    if (minutes < 1) return "just now"
    if (minutes < 60) return `${counted(minutes, "minute")} ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${counted(hours, "hour")} ago`
    return `${counted(Math.floor(hours / 24), "day")} ago`
}

// The newest fetch among the links, and how many repos the button would fetch now. The server
// decides what is due by the same rule: never fetched, or not for 48 hours.
export function statsSummary(links, now) {
    const times = links
        .filter((link) => link.kind === "github")
        .map((link) => readDate(link.stats_updated_at).getTime())
    const fetched = times.filter((time) => !Number.isNaN(time))
    const last = fetched.length > 0 ? timeAgo(now - Math.max(...fetched)) : "never"
    const due = times.filter((time) => Number.isNaN(time) || now - time > DUE_AFTER).length
    return due > 0 ? `Last updated: ${last} · ${counted(due, "repo")} due` : `Last updated: ${last}`
}

// What to say after a refresh. Nothing if every due repo was updated.
export function refreshReport({ due, errors, message, not_found_titles: missing }) {
    if (due === 0) return ["All stats are up to date."]
    const lines = []
    if (message) lines.push(message)
    if (errors > 0) lines.push(`Couldn't update ${counted(errors, "repo")}.`)
    if (missing.length > 0) lines.push(`Not found on GitHub: ${missing.join(", ")}`)
    return lines
}

// What to say when the server did not run a refresh. For these statuses it explains why itself.
export function refreshFailure(error) {
    if (error.status === 0) return "Can't reach the server."
    if ([409, 429, 503].includes(error.status) && error.response?.message) return error.response.message
    return "Couldn't update the stats. Try again."
}

// "all" is every category, and an empty tag is any tag.
function inCategoryWithTag(item, categoryId, tagId) {
    return (categoryId === "all" || item.category === categoryId) && (!tagId || item.tags?.includes(tagId))
}

// An empty search matches everything.
export function filterLinks(links, categoryId, search, tagId = "") {
    const query = search.trim().toLowerCase()
    return links.filter((link) =>
        inCategoryWithTag(link, categoryId, tagId) &&
        (link.title.toLowerCase().includes(query) || displayUrl(link.url).toLowerCase().includes(query)))
}

// Notes are searched by title and text.
export function filterNotes(notes, categoryId, search, tagId = "") {
    const query = search.trim().toLowerCase()
    return notes.filter((note) =>
        inCategoryWithTag(note, categoryId, tagId) &&
        (note.title.toLowerCase().includes(query) || note.text.toLowerCase().includes(query)))
}

// How many links and notes have a tag, as listed in the tag panel.
export function tagCounts(links, notes) {
    return `${counted(links, "link")} · ${counted(notes, "note")}`
}

// The same, for a sentence. Leaves out what the tag is not on, and is empty if it is on nothing.
export function tagUsedBy(links, notes) {
    return [links && counted(links, "link"), notes && counted(notes, "note")].filter(Boolean).join(" and ")
}
