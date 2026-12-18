import { tagProblem } from "../utils.js"

export function tagManager() {
    return {
        name: "",
        addMessage: "",
        // At most one row is being renamed or asking about deletion.
        editingId: "",
        editName: "",
        deletingId: "",
        rowMessage: "",
        busy: false,

        init() {
            this.$watch("$store.app.drawer", (drawer) => {
                if (drawer !== "tags") return
                Object.assign(this, { name: "", addMessage: "" })
                this.closeRow()
            })
        },

        get tags() {
            return this.$store.tags.inCategory(this.$store.app.filter)
        },

        isEditing(tag) {
            return this.editingId === tag.id
        },

        isDeleting(tag) {
            return this.deletingId === tag.id
        },

        isIdle(tag) {
            return !this.isEditing(tag) && !this.isDeleting(tag)
        },

        countLabel(tag) {
            const count = this.$store.tags.count(tag)
            return `${count} ${count === 1 ? "link" : "links"}`
        },

        question(tag) {
            const count = this.$store.tags.count(tag)
            if (count === 0) return `Delete “${tag.name}”?`
            if (count === 1) return `Delete “${tag.name}”? It comes off 1 link. The link stays.`
            return `Delete “${tag.name}”? It comes off ${count} links. The links stay.`
        },

        closeRow() {
            Object.assign(this, { editingId: "", editName: "", deletingId: "", rowMessage: "" })
        },

        startRename(tag) {
            this.closeRow()
            Object.assign(this, { editingId: tag.id, editName: tag.name })
            this.focus(tag.id, "input")
        },

        askToDelete(tag) {
            this.closeRow()
            this.deletingId = tag.id
            // The safe answer gets the focus.
            this.focus(tag.id, "[data-cancel]")
        },

        cancel(tag, button) {
            this.closeRow()
            this.focus(tag.id, button)
        },

        // Rows swap their controls, so focus moves once the new ones are on the page.
        focus(id, selector) {
            // Read now: the button that asked is gone by the next tick.
            const root = this.$root
            this.$nextTick(() => root.querySelector(`[data-tag="${id}"] ${selector}`)?.focus())
        },

        async add() {
            if (this.busy) return
            const name = this.name.trim()
            this.addMessage = name ? "" : "Enter a name for the tag."
            if (!name) return this.$refs.name.focus()

            this.busy = true
            this.closeRow()
            try {
                await this.$store.tags.create(name, this.$store.app.filter)
                this.name = ""
            } catch (error) {
                this.addMessage = tagProblem(error, "Couldn't add the tag. Try again.")
            } finally {
                this.busy = false
                this.$refs.name.focus()
            }
        },

        async rename(tag) {
            if (this.busy) return
            const name = this.editName.trim()
            this.rowMessage = name ? "" : "Enter a name for the tag."
            if (!name) return

            this.busy = true
            try {
                const found = await this.$store.tags.rename(tag.id, name)
                this.closeRow()
                if (found) this.focus(tag.id, "[data-rename]")
                else this.$refs.name.focus()
            } catch (error) {
                this.rowMessage = tagProblem(error, "Couldn't rename the tag. Try again.")
            } finally {
                this.busy = false
            }
        },

        async remove(tag) {
            if (this.busy) return
            this.busy = true
            this.rowMessage = ""
            try {
                await this.$store.tags.remove(tag.id)
                this.closeRow()
                this.$refs.name.focus()
            } catch (error) {
                this.rowMessage = tagProblem(error, "Couldn't delete the tag. Try again.")
            } finally {
                this.busy = false
            }
        },
    }
}
