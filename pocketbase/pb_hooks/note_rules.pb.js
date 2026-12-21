/// <reference path="../pb_data/types.d.ts" />

// A model hook, so this also applies to superusers working in the admin UI.

onRecordValidate((e) => {
    // Each hook runs in its own scope, so helpers are loaded inside it.
    const { readLinkUrl } = require(`${__hooks}/lib/link_url.js`)
    const { refuseTagsFromAnotherCategory } = require(`${__hooks}/lib/tag_match.js`)
    const record = e.record

    // Before the field checks, so a title or text of only spaces counts as blank.
    for (const field of ["title", "text", "source"]) {
        record.set(field, record.getString(field).trim())
    }

    // The source is optional. Only a new or changed one is checked and tidied.
    const source = record.getString("source")
    if (source && source !== record.original().getString("source")) {
        const link = readLinkUrl(source)
        if (link.problem) {
            throw new BadRequestError(link.problem.message,
                { source: new ValidationError(link.problem.code, link.problem.message) })
        }
        record.set("source", link.url)
    }

    if (!record.getString("category")) {
        record.set("category", e.app.findFirstRecordByData("categories", "is_system", true).id)
    }
    refuseTagsFromAnotherCategory(e.app, record)

    e.next()
}, "notes")
