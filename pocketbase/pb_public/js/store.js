import { categories, links } from "./sample-data.js"

// Also read by theme-init.js.
const THEME_KEY = "kb-theme"
const NO_DATA = "–"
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
    categories,
    links,
    filter: "all",
    drawer: null,
    selectedId: null,
    theme: document.documentElement.dataset.theme,

    init() {
        systemDark.addEventListener("change", () => {
            if (!savedTheme()) this.applyTheme(systemDark.matches ? "dark" : "light")
        })
    },

    get tabs() {
        const count = (id) => this.links.filter((link) => link.category === id).length
        return [
            { id: "all", label: `All (${this.links.length})` },
            ...this.categories.map(({ id, name }) => ({ id, label: `${name} (${count(id)})` })),
        ]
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

    starsLabel(link) {
        return `(${link.stars ?? NO_DATA} stars)`
    },

    releaseLabel(link) {
        return `Latest release: ${link.latest_release_at ?? NO_DATA}`
    },

    statsLine(link) {
        return `${link.stars ?? NO_DATA} stars · ${this.releaseLabel(link)}`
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
