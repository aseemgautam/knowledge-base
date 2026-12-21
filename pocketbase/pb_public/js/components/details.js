import { failureProblem, sameIds } from "../utils.js"

export function details() {
    return {
        category: "",
        tags: [],
        description: "",
        notes: "",
        busy: false,
        saved: false,
        saveMessage: "",
        removeMessage: "",
        // Counts openings and closings, so a late reply is not shown against the wrong panel.
        visit: 0,

        init() {
            this.$watch("$store.app.drawer", (drawer) => {
                this.visit++
                // Every opening starts from the saved text, which discards anything left unsaved.
                if (drawer !== "details") return
                const { category, tags, description, notes } = this.$store.app.selected
                Object.assign(this, {
                    category, tags: [...tags], description, notes, busy: false, saved: false, saveMessage: "", removeMessage: "",
                })
            })
        },

        get changed() {
            const link = this.$store.app.selected
            return this.category !== link.category || !sameIds(this.tags, link.tags) ||
                this.description !== link.description || this.notes !== link.notes
        },

        get cannotSave() {
            return this.busy || !this.changed
        },

        get saveStatus() {
            if (this.saveMessage) return this.saveMessage
            if (this.changed) return "Unsaved changes"
            return this.saved ? "Saved." : ""
        },

        // Tags belong to a category. Going back to the link's own category brings its tags back.
        categoryChanged() {
            const link = this.$store.app.selected
            this.tags = this.category === link.category ? [...link.tags] : []
            this.edited()
        },

        edited() {
            this.saved = false
            this.saveMessage = ""
        },

        async save() {
            if (this.cannotSave) return
            const { id, title, category: before, tags: tagsBefore } = this.$store.app.selected
            const fields = { description: this.description, notes: this.notes }
            // Sent only when picked, so saving notes never undoes a move or a retag made elsewhere.
            const moved = this.category !== before
            if (moved) fields.category = this.category
            if (moved || !sameIds(this.tags, tagsBefore)) fields.tags = [...this.tags]
            const visit = this.start()
            try {
                const link = await this.$store.app.saveLink(id, fields)
                if (link && visit === this.visit) {
                    // Follows a move made elsewhere, unless a category has been picked here.
                    if (this.category === before) this.category = link.category
                    if (!fields.tags && sameIds(this.tags, tagsBefore)) this.tags = [...link.tags]
                    this.saved = true
                }
            } catch (error) {
                if (visit !== this.visit) this.$store.app.notify(`Couldn't save “${title}”. Try again.`)
                else this.saveMessage = failureProblem(error, "Couldn't save. Try again.").message
            } finally {
                if (visit === this.visit) this.busy = false
            }
        },

        async remove() {
            if (this.busy) return
            const { id, title } = this.$store.app.selected
            const visit = this.start()
            try {
                await this.$store.app.removeLink(id)
            } catch (error) {
                if (visit !== this.visit) this.$store.app.notify(`Couldn't remove “${title}”. Try again.`)
                else this.removeMessage = failureProblem(error, "Couldn't remove the link. Try again.").message
            } finally {
                if (visit === this.visit) this.busy = false
            }
        },

        // Marks a request as running and clears the last one's messages.
        start() {
            this.busy = true
            this.saveMessage = ""
            this.removeMessage = ""
            return this.visit
        },
    }
}
