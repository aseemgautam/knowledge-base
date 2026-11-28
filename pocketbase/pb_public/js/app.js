import { addForm } from "./components/addForm.js"
import { details } from "./components/details.js"
import { drawer } from "./components/drawer.js"
import { loginForm } from "./components/login.js"
import { refresh } from "./components/refresh.js"
import { appStore } from "./store.js"

document.addEventListener("alpine:init", () => {
    window.Alpine.store("app", appStore)
    window.Alpine.data("drawer", drawer)
    window.Alpine.data("addForm", addForm)
    window.Alpine.data("details", details)
    window.Alpine.data("refresh", refresh)
    window.Alpine.data("loginForm", loginForm)
})
