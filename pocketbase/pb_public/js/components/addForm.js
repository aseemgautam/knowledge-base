import { failureProblem, newLinkProblem } from "../utils.js"

const BLANK = { url: "", title: "", summary: "", description: "", notes: "" }

export function addForm() {
    return {
        ...BLANK,
        category: "",
        tags: [],
        busy: false,
        message: "",
        failed: false,
        // The field the message is about, if any.
        invalid: "",

        init() {
            this.chooseDefaultCategory()
            // Categories arrive after the form exists. The next tick is after their options are drawn.
            this.$watch("$store.app.categories", () => this.$nextTick(() => this.chooseDefaultCategory()))
        },

        // There is nowhere to show a new link until the list has loaded.
        get unavailable() {
            return this.busy || this.$store.app.status !== "ready"
        },

        chooseDefaultCategory() {
            this.category = this.$store.app.categories.find((category) => category.is_system)?.id ?? ""
            this.tags = []
        },

        // Tags belong to a category, so the ones ticked no longer apply.
        categoryChanged() {
            this.tags = []
        },

        isInvalid(field) {
            return this.invalid === field
        },

        // Links the field at fault to its message. null leaves the attribute off.
        describedBy(field) {
            return this.invalid === field ? `add-${field}-error` : null
        },

        // A message about a field goes right under it. The rest go under the button.
        errorFor(field) {
            return this.invalid === field ? this.message : ""
        },

        get formMessage() {
            return this.invalid ? "" : this.message
        },

        async submit() {
            if (this.unavailable) return
            const fields = {
                url: this.url.trim(),
                title: this.title.trim(),
                summary: this.summary.trim(),
                description: this.description,
                notes: this.notes,
                category: this.category,
                tags: this.$store.tags.existing(this.tags),
            }
            this.message = ""
            this.failed = false
            this.invalid = ""

            const problem = newLinkProblem(fields)
            if (problem) return this.fail(problem)

            this.busy = true
            try {
                const link = await this.$store.app.addLink(fields)
                Object.assign(this, BLANK)
                this.chooseDefaultCategory()
                this.message = `Added: ${link.title}.`
                this.reveal("formMessage")
            } catch (error) {
                this.fail(failureProblem(error, "Couldn't add the link. Try again."))
            } finally {
                this.busy = false
            }
        },

        fail({ field, message }) {
            this.failed = true
            this.invalid = field
            this.message = message
            if (field) this.$refs[field].focus()
            this.reveal(field ? `${field}Error` : "formMessage")
        },

        // Scrolls the menu just far enough to show a message, once it is on the page.
        reveal(ref) {
            this.$nextTick(() => this.$refs[ref].scrollIntoView({ block: "nearest" }))
        },
    }
}
