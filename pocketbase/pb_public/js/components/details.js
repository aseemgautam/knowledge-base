import { failureProblem } from "../utils.js"

export function details() {
    return {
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
                const { description, notes } = this.$store.app.selected
                Object.assign(this, {
                    description, notes, busy: false, saved: false, saveMessage: "", removeMessage: "",
                })
            })
        },

        get changed() {
            const link = this.$store.app.selected
            return this.description !== link.description || this.notes !== link.notes
        },

        get cannotSave() {
            return this.busy || !this.changed
        },

        get saveStatus() {
            if (this.saveMessage) return this.saveMessage
            if (this.changed) return "Unsaved changes"
            return this.saved ? "Saved." : ""
        },

        edited() {
            this.saved = false
            this.saveMessage = ""
        },

        async save() {
            if (this.cannotSave) return
            const { id, title } = this.$store.app.selected
            const visit = this.start()
            try {
                const link = await this.$store.app.saveLink(id, { description: this.description, notes: this.notes })
                if (link && visit === this.visit) this.saved = true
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
