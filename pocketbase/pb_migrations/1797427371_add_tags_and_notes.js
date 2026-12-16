/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
    const signedIn = '@request.auth.id != ""'
    const rules = {
        listRule: signedIn,
        viewRule: signedIn,
        createRule: signedIn,
        updateRule: signedIn,
        deleteRule: signedIn,
    }
    const timestamps = [
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ]

    const category = {
        name: "category",
        type: "relation",
        required: true,
        maxSelect: 1,
        collectionId: app.findCollectionByNameOrId("categories").id,
        cascadeDelete: false,
    }

    const tags = new Collection({
        type: "base",
        name: "tags",
        ...rules,
        fields: [
            { name: "name", type: "text", required: true, max: 80 },
            category,
            ...timestamps,
        ],
        indexes: ["CREATE UNIQUE INDEX idx_tags_name ON tags (name COLLATE NOCASE)"],
    })
    app.save(tags)

    // Not required, so deleting a tag takes it off its links and notes.
    const tagged = {
        name: "tags",
        type: "relation",
        maxSelect: 20,
        collectionId: tags.id,
        cascadeDelete: false,
    }

    const notes = new Collection({
        type: "base",
        name: "notes",
        ...rules,
        fields: [
            { name: "title", type: "text", required: true, max: 120 },
            { name: "text", type: "text", required: true, max: 10000 },
            { name: "source", type: "url" },
            category,
            tagged,
            ...timestamps,
        ],
    })
    app.save(notes)

    const links = app.findCollectionByNameOrId("links")
    links.fields.add(new RelationField(tagged))
    app.save(links)
}, (app) => {
    const links = app.findCollectionByNameOrId("links")
    links.fields.removeByName("tags")
    app.save(links)

    app.delete(app.findCollectionByNameOrId("notes"))
    app.delete(app.findCollectionByNameOrId("tags"))
})
