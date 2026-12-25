import { signInMessage } from "../utils.js"

export function loginForm() {
    return {
        email: "",
        password: "",
        passwordShown: false,
        busy: false,
        message: "",

        get passwordType() {
            return this.passwordShown ? "text" : "password"
        },

        get toggleLabel() {
            return this.passwordShown ? "Hide password" : "Show password"
        },

        get toggleIcon() {
            return this.passwordShown ? "icons.svg#eye-off" : "icons.svg#eye"
        },

        togglePassword() {
            this.passwordShown = !this.passwordShown
        },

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
