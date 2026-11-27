/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
    const signedIn = '@request.auth.id != ""'

    // Only the server may write these.
    const noStats = [
        "stars",
        "latest_release_at",
        "stats_status",
        "stats_updated_at",
    ].map((field) => `@request.body.${field}:isset = false`).join(" && ")

    // Only description and notes may change on an existing link.
    const fixedFields = [
        "url",
        "title",
        "summary",
        "category",
        "kind",
    ].map((field) => `@request.body.${field}:changed = false`).join(" && ")

    const categories = new Collection({
        type: "base",
        name: "categories",
        listRule: signedIn,
        viewRule: signedIn,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
            { name: "name", type: "text", required: true },
            {
                name: "color",
                type: "select",
                required: true,
                maxSelect: 1,
                values: ["blue", "purple", "green", "orange", "red", "teal", "pink", "grey"],
            },
            { name: "sort_order", type: "number" },
            { name: "is_system", type: "bool" },
        ],
        indexes: ["CREATE UNIQUE INDEX idx_categories_name ON categories (name)"],
    })
    app.save(categories)

    const links = new Collection({
        type: "base",
        name: "links",
        listRule: signedIn,
        viewRule: signedIn,
        createRule: `${signedIn} && ${noStats}`,
        updateRule: `${signedIn} && ${fixedFields} && ${noStats}`,
        deleteRule: signedIn,
        fields: [
            { name: "url", type: "url", required: true },
            { name: "title", type: "text", required: true, max: 120 },
            { name: "summary", type: "text", required: true, max: 200 },
            { name: "description", type: "text", max: 5000 },
            { name: "notes", type: "text", max: 10000 },
            {
                name: "category",
                type: "relation",
                required: true,
                maxSelect: 1,
                collectionId: categories.id,
                cascadeDelete: false,
            },
            { name: "kind", type: "select", maxSelect: 1, values: ["github", "web"] },
            { name: "stars", type: "number" },
            { name: "latest_release_at", type: "date" },
            {
                name: "stats_status",
                type: "select",
                maxSelect: 1,
                values: ["pending", "ok", "no_releases", "not_found", "error"],
            },
            { name: "stats_updated_at", type: "date" },
            { name: "created", type: "autodate", onCreate: true },
            { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
        ],
        indexes: ["CREATE UNIQUE INDEX idx_links_url ON links (url)"],
    })
    app.save(links)

    const seed = [
        ["Orchestration", "blue", false],
        ["Context & Memory", "purple", false],
        ["Skills", "green", false],
        ["Best Practices", "orange", false],
        ["Uncategorised", "grey", true],
    ]
    seed.forEach(([name, color, isSystem], index) => {
        const category = new Record(categories)
        category.set("name", name)
        category.set("color", color)
        category.set("sort_order", index + 1)
        category.set("is_system", isSystem)
        app.save(category)
    })

    // Turn off public sign-up.
    const users = app.findCollectionByNameOrId("users")
    users.createRule = null
    app.save(users)

    const settings = app.settings()
    settings.rateLimits.enabled = true
    app.save(settings)
}, (app) => {
    app.delete(app.findCollectionByNameOrId("links"))
    app.delete(app.findCollectionByNameOrId("categories"))

    const users = app.findCollectionByNameOrId("users")
    users.createRule = ""
    app.save(users)

    const settings = app.settings()
    settings.rateLimits.enabled = false
    app.save(settings)
})
