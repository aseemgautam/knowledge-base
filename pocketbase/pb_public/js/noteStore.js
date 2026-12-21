import * as api from "./api.js"
import { isWebUrl } from "./utils.js"

const GONE = "This note no longer exists."
const NO_NOTE = { title: "", text: "", source: "", category: "", tags: [] }

const app = () => window.Alpine.store("app")

export const noteStore = {
    list: [],
    // The note in the panel. Empty while the panel holds a new one.
    selectedId: "",
    // The removed note, which its panel still shows while sliding shut.
    removed: null,

    set(notes) {
        this.list = notes
    },

    reset() {
        Object.assign(this, { list: [], selectedId: "", removed: null })
    },

    get selected() {
        const note = this.list.find((candidate) => candidate.id === this.selectedId)
        if (note) return note
        return this.removed?.id === this.selectedId ? this.removed : NO_NOTE
    },

    get heading() {
        return this.selectedId ? this.selected.title : "New note"
    },

    canOpen(note) {
        return isWebUrl(note.source)
    },

    // Nothing changes on screen until the server confirms. A failure is thrown to the panel that asked.
    async create(fields) {
        const note = await api.createNote(fields)
        if (app().signedIn) {
            this.list.unshift(note)
            this.selectedId = note.id
            app().showAll()
        }
        return note
    },

    // Resolves to the saved note, or to null if it turned out to be gone.
    async save(id, fields) {
        try {
            const saved = await api.updateNote(id, fields)
            this.list = this.list.map((note) => (note.id === id ? saved : note))
            return saved
        } catch (error) {
            if (error.status !== 404) throw error
            this.drop(id)
            app().notify(GONE)
            return null
        }
    },

    async remove(id) {
        try {
            await api.deleteNote(id)
            this.drop(id)
        } catch (error) {
            // Already removed elsewhere.
            if (error.status !== 404) throw error
            this.drop(id)
            app().notify(GONE)
        }
    },

    // Takes a note off the screen, closing its panel if that is open.
    drop(id) {
        const note = this.list.find((candidate) => candidate.id === id)
        if (!note) return
        const panelOpen = app().drawer === "note" && this.selectedId === id
        if (panelOpen) this.removed = note
        this.list = this.list.filter((candidate) => candidate.id !== id)
        if (panelOpen) app().closeDrawer()
    },
}
