import { signInMessage } from "../utils.js"

export function loginForm() {
    return {
        email: "",
        password: "",
        busy: false,
        message: "",

        async submit() {
            this.busy = true
            this.message = ""
            try {
                await this.$store.app.signIn(this.email, this.password)
            } catch (error) {
                this.message = signInMessage(error)
            } finally {
                this.busy = false
            }
        },
    }
}
