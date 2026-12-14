/// <reference path="../pb_data/types.d.ts" />

function setUpdateRule(app, fixed) {
    const unchanged = fixed.map((field) => `@request.body.${field}:changed = false`)
    // Only the server may write these.
    const unset = ["stars", "latest_release_at", "stats_status", "stats_updated_at"]
        .map((field) => `@request.body.${field}:isset = false`)

    const links = app.findCollectionByNameOrId("links")
    links.updateRule = ['@request.auth.id != ""', ...unchanged, ...unset].join(" && ")
    app.save(links)
}

// Lets a link move to another category.
migrate((app) => {
    setUpdateRule(app, ["url", "title", "summary", "kind"])
}, (app) => {
    setUpdateRule(app, ["url", "title", "summary", "category", "kind"])
})
