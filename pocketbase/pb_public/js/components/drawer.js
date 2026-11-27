export function drawer(name) {
    return {
        init() {
            // x-trap tries to focus after a fixed delay, which can be before the drawer is displayed.
            // Alpine holds $nextTick until it is, so focus is moved then.
            this.$watch("isOpen", (open) => {
                if (open) this.$nextTick(() => this.$refs.close.focus())
            })
        },

        get isOpen() {
            return this.$store.app.drawer === name
        },

        // A string, because Alpine removes the attribute for a boolean false.
        get ariaHidden() {
            return String(!this.isOpen)
        },

        close() {
            if (this.isOpen) this.$store.app.closeDrawer()
        },

        // Only the backdrop closes the drawer. A text selection dragged outside it must not.
        closeOnBackdrop(event) {
            if (event.target.matches(".backdrop")) this.close()
        },
    }
}
