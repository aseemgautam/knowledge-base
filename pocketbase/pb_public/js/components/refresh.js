import { refreshFailure, refreshReport, statsSummary } from "../utils.js"

export function refresh() {
    return {
        busy: false,
        report: [],
        failed: false,
        // "Last updated" is measured from here.
        now: Date.now(),

        init() {
            this.$watch("$store.app.drawer", (drawer, previous) => {
                this.now = Date.now()
                // Cleared once seen. One that arrives while the menu is closed waits until it opens.
                if (previous === "menu") this.report = []
            })
            // "All stats are up to date" stops being true when a link is added.
            this.$watch("$store.app.links.length", () => {
                this.report = []
            })
        },

        get unavailable() {
            return this.busy || this.$store.app.status !== "ready"
        },

        get label() {
            return this.busy ? "Updating…" : "Update GitHub stats"
        },

        get lastUpdated() {
            return statsSummary(this.$store.app.links, this.now)
        },

        get reportText() {
            return this.report.join("\n")
        },

        async run() {
            if (this.unavailable) return
            this.busy = true
            this.report = []
            try {
                const summary = await this.$store.app.refreshStats()
                this.failed = summary.due > 0
                this.report = refreshReport(summary)
            } catch (error) {
                this.failed = true
                this.report = [refreshFailure(error)]
            } finally {
                this.busy = false
                this.now = Date.now()
            }
        },
    }
}
