import * as api from "./api.js"
import { displayUrl, filterLinks, filterNotes, isWebUrl, repoStats } from "./utils.js"
import { VERSION } from "./version.js"

// Also read by theme-init.js.
const THEME_KEY = "kb-theme"
const NO_LINK = { url: "", title: "", summary: "", description: "", notes: "", category: "", tags: [], kind: "" }
const NO_CATEGORY = { name: "", color: "grey" }
const GONE = "This link no longer exists."

const systemDark = matchMedia("(prefers-color-scheme: dark)")
const tagStore = () => window.Alpine.store("tags")
const noteStore = () => window.Alpine.store("notes")

// Kept outside the store: they are never displayed, so they need not be reactive.
let opener = null
// Where the opened card was, for when it has left the screen by the time its panel closes.
let openerPosition = 0

// A removed or moved card cannot take focus back, so it goes to the one now in its place.
function focusAfterClosing() {
    if (opener?.isConnected) return opener
    return document.querySelectorAll(".card__open")[openerPosition] ?? document.getElementById("menu-button")
}

function savedTheme() {
    try {
        return localStorage.getItem(THEME_KEY)
    } catch {
        return null
    }
}

export const appStore = {
    versionLabel: `v${VERSION}`,
    signedIn: api.isSignedIn(),
    status: "loading", // "loading", "error" or "ready"
    categories: [],
    links: [],
    view: "links", // "links" or "notes"
    filter: "all",
    search: "",
    drawer: null,
    selectedId: null,
    // News above the cards, for when there is no panel left to show it in.
    notice: "",
    // The removed link, which its panel still shows while sliding shut.
    removed: null,
    theme: document.documentElement.dataset.theme,

    init() {
        systemDark.addEventListener("change", () => {
            if (!savedTheme()) this.applyTheme(systemDark.matches ? "dark" : "light")
        })
        api.onSessionChange((signedIn) => this.sessionChanged(signedIn))
        if (this.signedIn) api.refreshSession().then(() => this.load())
    },

    signIn(email, password) {
        return api.signIn(email, password)
    },

    signOut() {
        this.closeDrawer()
        api.signOut()
    },

    sessionChanged(signedIn) {
        // A renewed session needs no reload.
        if (signedIn === this.signedIn) return
        this.signedIn = signedIn
        if (signedIn) {
            this.load()
            return
        }
        // Nothing of the owner's stays in memory after signing out.
        Object.assign(this, {
            status: "loading", categories: [], links: [], view: "links", filter: "all", search: "", drawer: null,
            selectedId: null, notice: "", removed: null,
        })
        tagStore().reset()
        noteStore().reset()
    },

    async load() {
        if (!this.signedIn) return
        this.status = "loading"
        try {
            const [categories, links, notes, tags] = await Promise.all([
                api.listCategories(), api.listLinks(), api.listNotes(), api.listTags(),
            ])
            // The owner may have signed out while waiting.
            if (!this.signedIn) return
            noteStore().set(notes)
            tagStore().set(tags)
            Object.assign(this, { categories, links, status: "ready" })
        } catch {
            this.status = "error"
        }
    },

    get isNotes() {
        return this.view === "notes"
    },

    get noun() {
        return this.isNotes ? "notes" : "links"
    },

    get viewTitle() {
        return this.isNotes ? "Notes" : "Links"
    },

    setView(view) {
        this.view = view
    },

    // What the page is showing, before and after the search.
    matching(search) {
        return this.isNotes
            ? filterNotes(noteStore().list, this.filter, search, tagStore().selected)
            : filterLinks(this.links, this.filter, search, tagStore().selected)
    },

    get tabs() {
        const items = this.isNotes ? noteStore().list : this.links
        const find = this.isNotes ? filterNotes : filterLinks
        const count = (id) => find(items, id, "").length
        return [
            { id: "all", label: `All (${count("all")})` },
            ...this.categories.map(({ id, name }) => ({ id, label: `${name} (${count(id)})` })),
        ]
    },

    get visibleLinks() {
        return filterLinks(this.links, this.filter, this.search, tagStore().selected)
    },

    get visibleNotes() {
        return filterNotes(noteStore().list, this.filter, this.search, tagStore().selected)
    },

    get searchHint() {
        const category = this.categories.find(({ id }) => id === this.filter)
        return `Search in ${category?.name ?? "All"}`
    },

    // What to say instead of the cards. Empty while there are cards to show.
    get listMessage() {
        if (this.status === "loading") return `Loading ${this.noun}…`
        if (this.status === "error") return `Couldn't load your ${this.noun}.`
        if (this.matching(this.search).length > 0) return ""
        if (this.matching("").length > 0) return `No ${this.noun} match your search.`
        if (tagStore().selected) return `No ${this.noun} have this tag yet.`
        return this.isNotes ? "Nothing here yet. Choose New note to write one." : "Nothing here yet. Open the menu to add a link."
    },

    selectFilter(id) {
        this.filter = id
        tagStore().clearFilter()
    },

    get selected() {
        const link = this.links.find((candidate) => candidate.id === this.selectedId)
        if (link) return link
        return this.removed?.id === this.selectedId ? this.removed : NO_LINK
    },

    // Nothing changes on screen until the server confirms. A failure is thrown to the form that asked.
    async addLink(fields) {
        const link = await api.createLink(fields)
        if (this.signedIn) {
            this.links.unshift(link)
            this.showAll()
        }
        return link
    },

    // So that something just added is not hidden by a search or filter.
    showAll() {
        this.search = ""
        this.selectFilter("all")
    },

    // Resolves to the saved link, or to null if it turned out to be gone.
    async saveLink(id, fields) {
        try {
            const saved = await api.updateLink(id, fields)
            this.links = this.links.map((link) => (link.id === id ? saved : link))
            return saved
        } catch (error) {
            if (error.status !== 404) throw error
            this.dropLink(id)
            this.notify(GONE)
            return null
        }
    },

    async removeLink(id) {
        try {
            await api.deleteLink(id)
            this.dropLink(id)
        } catch (error) {
            // Already removed elsewhere.
            if (error.status !== 404) throw error
            this.dropLink(id)
            this.notify(GONE)
        }
    },

    // Resolves to what the server did. Only the stats are copied onto the loaded links, so notes saved
    // in the meantime are not overwritten.
    async refreshStats() {
        const summary = await api.refreshStats()
        const fetched = new Map((await api.listLinks()).map((link) => [link.id, link]))
        this.links = this.links.map((link) => {
            const fresh = fetched.get(link.id)
            if (!fresh) return link
            const { stars, latest_release_at, stats_status, stats_updated_at } = fresh
            return { ...link, stars, latest_release_at, stats_status, stats_updated_at }
        })
        return summary
    },

    // Takes a link off the screen, closing its panel if that is open.
    dropLink(id) {
        const link = this.links.find((candidate) => candidate.id === id)
        if (!link) return
        const panelOpen = this.drawer === "details" && this.selectedId === id
        if (panelOpen) this.removed = link
        this.links = this.links.filter((candidate) => candidate.id !== id)
        if (panelOpen) this.closeDrawer()
    },

    notify(message) {
        if (this.signedIn) this.notice = message
    },

    categoryOf(link) {
        return this.categories.find((category) => category.id === link.category) ?? NO_CATEGORY
    },

    isRepo(link) {
        return link.kind === "github"
    },

    kindName(link) {
        return this.isRepo(link) ? "GitHub repo" : "Web page"
    },

    kindIcon(link) {
        return `icons.svg#${this.isRepo(link) ? "git-branch" : "globe"}`
    },

    canOpen(link) {
        return isWebUrl(link.url)
    },

    // null makes Alpine leave the href off altogether.
    href(link) {
        return this.canOpen(link) ? link.url : null
    },

    shownUrl(link) {
        return displayUrl(link.url)
    },

    starsLabel(link) {
        return `(${repoStats(link).stars})`
    },

    releaseLabel(link) {
        return repoStats(link).release
    },

    statsLine(link) {
        const { stars, release } = repoStats(link)
        return `${stars} · ${release}`
    },

    warning(link) {
        return this.isRepo(link) ? repoStats(link).warning : ""
    },

    openMenu(event) {
        this.openDrawer("menu", event.currentTarget)
    },

    openNote(id, event) {
        noteStore().selectedId = id
        openerPosition = this.visibleNotes.findIndex((note) => note.id === id)
        this.openDrawer("note", event.currentTarget.querySelector(".card__open"))
    },

    newNote(event) {
        noteStore().selectedId = ""
        this.openDrawer("note", event.currentTarget)
    },

    openTags(event) {
        this.openDrawer("tags", event.currentTarget)
    },

    openDetails(id, event) {
        this.selectedId = id
        openerPosition = this.visibleLinks.findIndex((link) => link.id === id)
        // Focus returns to the title button, whichever part of the card was clicked.
        this.openDrawer("details", event.currentTarget.querySelector(".card__open"))
    },

    openDrawer(name, openedBy) {
        this.notice = ""
        opener = openedBy
        this.drawer = name
    },

    closeDrawer() {
        // Focus must leave the drawer before it is marked aria-hidden.
        document.activeElement?.blur()
        this.drawer = null
        // Looked up after the page has caught up with the change.
        window.Alpine.nextTick(() => focusAfterClosing()?.focus())
    },

    toggleTheme() {
        this.applyTheme(this.theme === "dark" ? "light" : "dark")
        try {
            localStorage.setItem(THEME_KEY, this.theme)
        } catch {
            // The choice then lasts until the page is reloaded.
        }
    },

    applyTheme(theme) {
        this.theme = theme
        document.documentElement.dataset.theme = theme
    },
}
