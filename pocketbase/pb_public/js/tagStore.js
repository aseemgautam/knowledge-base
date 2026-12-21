import * as api from "./api.js"
import { filterLinks, filterNotes } from "./utils.js"

const app = () => window.Alpine.store("app")
const notes = () => window.Alpine.store("notes")
const byName = (a, b) => a.name.localeCompare(b.name)

export const tagStore = {
    list: [],
    // The tag the links are filtered by. Empty for no filter.
    selected: "",

    get heading() {
        const category = app().categories.find(({ id }) => id === app().filter)
        return `Tags in ${category?.name ?? ""}`
    },

    set(tags) {
        this.list = [...tags].sort(byName)
    },

    reset() {
        Object.assign(this, { list: [], selected: "" })
    },

    clearFilter() {
        this.selected = ""
    },

    toggle(id) {
        this.selected = this.selected === id ? "" : id
    },

    inCategory(category) {
        return this.list.filter((tag) => tag.category === category)
    },

    of(link) {
        return this.list.filter((tag) => link.tags?.includes(tag.id))
    },

    existing(ids) {
        return ids.filter((id) => this.list.some((tag) => tag.id === id))
    },

    linkCount(tag) {
        return filterLinks(app().links, tag.category, "", tag.id).length
    },

    noteCount(tag) {
        return filterNotes(notes().list, tag.category, "", tag.id).length
    },

    // The pills count what the page is showing.
    count(tag) {
        return app().view === "notes" ? this.noteCount(tag) : this.linkCount(tag)
    },

    chipLabel(tag) {
        return `${tag.name} (${this.count(tag)})`
    },

    async create(name, category) {
        const tag = await api.createTag({ name, category })
        this.set([...this.list, tag])
    },

    // Resolves to false if the tag turned out to be gone.
    async rename(id, name) {
        try {
            const saved = await api.renameTag(id, name)
            this.set(this.list.map((tag) => (tag.id === id ? saved : tag)))
            return true
        } catch (error) {
            if (error.status !== 404) throw error
            this.drop(id)
            return false
        }
    },

    async remove(id) {
        try {
            await api.deleteTag(id)
        } catch (error) {
            // Already deleted elsewhere.
            if (error.status !== 404) throw error
        }
        this.drop(id)
    },

    // The server has taken it off its links, so the loaded ones must not send it back.
    drop(id) {
        this.list = this.list.filter((tag) => tag.id !== id)
        if (this.selected === id) this.clearFilter()
        for (const item of [...app().links, ...notes().list]) {
            if (item.tags?.includes(id)) item.tags = item.tags.filter((other) => other !== id)
        }
    },
}
