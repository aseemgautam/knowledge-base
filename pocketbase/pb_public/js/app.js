import { addForm } from "./components/addForm.js"
import { details } from "./components/details.js"
import { drawer } from "./components/drawer.js"
import { loginForm } from "./components/login.js"
import { noteDetails } from "./components/noteDetails.js"
import { refresh } from "./components/refresh.js"
import { tagManager } from "./components/tagManager.js"
import { noteStore } from "./noteStore.js"
import { appStore } from "./store.js"
import { tagStore } from "./tagStore.js"

document.addEventListener("alpine:init", () => {
    // Before the app store, which fills them as soon as it starts.
    window.Alpine.store("tags", tagStore)
    window.Alpine.store("notes", noteStore)
    window.Alpine.store("app", appStore)
    window.Alpine.data("drawer", drawer)
    window.Alpine.data("addForm", addForm)
    window.Alpine.data("details", details)
    window.Alpine.data("noteDetails", noteDetails)
    window.Alpine.data("refresh", refresh)
    window.Alpine.data("loginForm", loginForm)
    window.Alpine.data("tagManager", tagManager)
})
