import { noteFailure, noteProblem, sameIds } from "../utils.js"

export function noteDetails() {
    return {
        title: "",
        text: "",
        source: "",
        category: "",
        tags: [],
        busy: false,
        saved: false,
        message: "",
        failed: false,
        // The field the message is about, if any.
        invalid: "",
        removeMessage: "",
        // Counts openings and closings, so a late reply is not shown against the wrong panel.
        visit: 0,
        // The id of the note the fields hold. Empty for a new one.
        noteId: "",
        // What was typed into a new note that was closed without saving.
        draft: null,

        init() {
            this.$watch("$store.app.drawer", (drawer, previous) => {
                this.visit++
                if (drawer === "note") this.open()
                else if (previous === "note") this.keepDraft()
            })
            this.$watch("$store.app.signedIn", () => { this.draft = null })
        },

        get isNew() {
            return !this.$store.notes.selectedId
        },

        // A new note picks up where the last one was left. A saved note starts from its saved version,
        // which discards edits left unsaved.
        open() {
            if (this.isNew && this.draft) this.restore()
            else this.load()
        },

        load() {
            const { title, text, source, category, tags } = this.$store.notes.selected
            this.noteId = this.$store.notes.selectedId
            this.fill({ title, text, source, category: category || this.startingCategory(), tags })
        },

        fill({ title, text, source, category, tags }) {
            Object.assign(this, {
                title, text, source, category, tags: [...tags],
                busy: false, saved: false, message: "", failed: false, invalid: "", removeMessage: "",
            })
        },

        // The category may have been deleted since, and its tags with it.
        restore() {
            const { category, tags, ...typed } = this.draft
            const there = this.$store.app.categories.some((candidate) => candidate.id === category)
            this.noteId = ""
            this.fill({ ...typed, category: there ? category : this.startingCategory(), tags: there ? tags : [] })
        },

        keepDraft() {
            if (this.noteId) return
            const { title, text, source, category, tags } = this
            const typed = [title, text, source].some((field) => field.trim())
            this.draft = typed ? { title, text, source, category, tags: [...tags] } : null
        },

        // A new note starts in the category being browsed.
        startingCategory() {
            const { filter, categories } = this.$store.app
            return filter === "all" ? categories.find((category) => category.is_system)?.id ?? "" : filter
        },

        // What to send. For a saved note, only what was changed, so saving one field never undoes an
        // edit made elsewhere to another.
        get fields() {
            const values = { title: this.title.trim(), text: this.text.trim(), source: this.source.trim() }
            const tags = this.$store.tags.existing(this.tags)
            if (this.isNew) return { ...values, category: this.category, tags }

            const note = this.$store.notes.selected
            const sent = {}
            for (const [field, value] of Object.entries(values)) {
                if (value !== note[field]) sent[field] = value
            }
            const moved = this.category !== note.category
            if (moved) sent.category = this.category
            if (moved || !sameIds(this.tags, note.tags)) sent.tags = tags
            return sent
        },

        get changed() {
            return Object.keys(this.fields).length > 0
        },

        get cannotSave() {
            return this.busy || (!this.isNew && !this.changed)
        },

        get saveStatus() {
            if (this.message && !this.invalid) return this.message
            if (!this.isNew && this.changed) return "Unsaved changes"
            return this.saved ? "Saved." : ""
        },

        isInvalid(field) {
            return this.invalid === field
        },

        // Links the field at fault to its message. null leaves the attribute off.
        describedBy(field) {
            return this.invalid === field ? `note-${field}-error` : null
        },

        errorFor(field) {
            return this.invalid === field ? this.message : ""
        },

        // Tags belong to a category. Going back to the note's own category brings its tags back.
        categoryChanged() {
            this.tags = this.category === this.$store.notes.selected.category ? [...this.$store.notes.selected.tags] : []
            this.edited()
        },

        edited() {
            this.saved = false
            this.message = ""
            this.invalid = ""
        },

        async save() {
            if (this.cannotSave) return
            const { title } = this.$store.notes.selected
            this.edited()
            this.failed = false
            this.removeMessage = ""

            const problem = noteProblem({ title: this.title.trim(), text: this.text.trim(), source: this.source.trim() })
            if (problem) return this.fail(problem)

            const fields = this.fields
            const visit = this.visit
            const creating = this.isNew
            this.busy = true
            try {
                const { id } = this.$store.notes.selected
                const note = creating ? await this.$store.notes.create(fields) : await this.$store.notes.save(id, fields)
                // Saved, even if the panel was closed meanwhile, so nothing is left to pick up again.
                if (note && creating) this.draft = null
                if (note && visit === this.visit) {
                    this.load()
                    this.saved = true
                }
            } catch (error) {
                if (visit !== this.visit) this.$store.app.notify(`Couldn't save “${fields.title ?? title}”. Try again.`)
                else this.fail(noteFailure(error, "Couldn't save. Try again."))
            } finally {
                if (visit === this.visit) this.busy = false
            }
        },

        fail({ field, message }) {
            this.failed = true
            this.invalid = field
            this.message = message
            if (field) this.$refs[field].focus()
        },

        async remove() {
            if (this.busy || this.isNew) return
            const { id, title } = this.$store.notes.selected
            const visit = this.visit
            this.busy = true
            this.removeMessage = ""
            try {
                await this.$store.notes.remove(id)
            } catch (error) {
                if (visit !== this.visit) this.$store.app.notify(`Couldn't remove “${title}”. Try again.`)
                else this.removeMessage = noteFailure(error, "Couldn't remove the note. Try again.").message
            } finally {
                if (visit === this.visit) this.busy = false
            }
        },
    }
}
