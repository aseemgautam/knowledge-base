import * as api from "./api.js"
import { displayUrl, filterLinks, isWebUrl, repoStats } from "./utils.js"

// Also read by theme-init.js.
const THEME_KEY = "kb-theme"
const NO_LINK = { url: "", title: "", summary: "", description: "", notes: "", category: "", kind: "" }
const NO_CATEGORY = { name: "", color: "grey" }

const systemDark = matchMedia("(prefers-color-scheme: dark)")

// Kept outside the store: it is never displayed, so it need not be reactive.
let opener = null

function savedTheme() {
    try {
        return localStorage.getItem(THEME_KEY)
    } catch {
        return null
    }
}

export const appStore = {
    signedIn: api.isSignedIn(),
    status: "loading", // "loading", "error" or "ready"
    categories: [],
    links: [],
    filter: "all",
    search: "",
    drawer: null,
    selectedId: null,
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
            status: "loading", categories: [], links: [], filter: "all", search: "", drawer: null, selectedId: null,
        })
    },

    async load() {
        if (!this.signedIn) return
        this.status = "loading"
        try {
            const [categories, links] = await Promise.all([api.listCategories(), api.listLinks()])
            // The owner may have signed out while waiting.
            if (!this.signedIn) return
            Object.assign(this, { categories, links, status: "ready" })
        } catch {
            this.status = "error"
        }
    },

    get tabs() {
        const count = (id) => filterLinks(this.links, id, "").length
        return [
            { id: "all", label: `All (${count("all")})` },
            ...this.categories.map(({ id, name }) => ({ id, label: `${name} (${count(id)})` })),
        ]
    },

    get visibleLinks() {
        return filterLinks(this.links, this.filter, this.search)
    },

    get searchHint() {
        const category = this.categories.find(({ id }) => id === this.filter)
        return `Search in ${category?.name ?? "All"}`
    },

    // What to say instead of the cards. Empty while there are cards to show.
    get listMessage() {
        if (this.status === "loading") return "Loading links…"
        if (this.status === "error") return "Couldn't load your links."
        if (this.visibleLinks.length > 0) return ""
        return filterLinks(this.links, this.filter, "").length > 0
            ? "No links match your search."
            : "Nothing here yet. Open the menu to add a link."
    },

    selectFilter(id) {
        this.filter = id
    },

    get selected() {
        return this.links.find((link) => link.id === this.selectedId) ?? NO_LINK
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

    openDetails(id, event) {
        this.selectedId = id
        // Focus returns to the title button, whichever part of the card was clicked.
        this.openDrawer("details", event.currentTarget.querySelector(".card__open"))
    },

    openDrawer(name, openedBy) {
        opener = openedBy
        this.drawer = name
    },

    closeDrawer() {
        // Focus must leave the drawer before it is marked aria-hidden.
        document.activeElement?.blur()
        this.drawer = null
        window.Alpine.nextTick(() => opener?.focus())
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
