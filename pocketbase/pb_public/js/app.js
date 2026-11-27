import { drawer } from "./components/drawer.js"
import { loginForm } from "./components/login.js"
import { appStore } from "./store.js"

document.addEventListener("alpine:init", () => {
    window.Alpine.store("app", appStore)
    window.Alpine.data("drawer", drawer)
    window.Alpine.data("loginForm", loginForm)
})
