/// <reference path="../pb_data/types.d.ts" />

// A model hook, so this also applies to superusers working in the admin UI.

onRecordValidate((e) => {
    // Each hook runs in its own scope, so helpers are loaded inside it.
    const { readLinkUrl } = require(`${__hooks}/lib/link_url.js`)
    const { refuseTagsFromAnotherCategory } = require(`${__hooks}/lib/tag_match.js`)
    const record = e.record

    const refuse = ({ code, message }) => {
        throw new BadRequestError(message, { url: new ValidationError(code, message) })
    }

    // Before the field checks, so a title or summary of only spaces counts as blank.
    record.set("title", record.getString("title").trim())
    record.set("summary", record.getString("summary").trim())

    const url = record.getString("url")
    const link = readLinkUrl(url)

    // Only a new or changed address is checked and tidied, so editing notes never rewrites one.
    // A new link with no address is left to the field's own "cannot be blank".
    if (url !== record.original().getString("url")) {
        if (link.problem) refuse(link.problem)
        record.set("url", link.url)

        // The unique index compares exactly, but GitHub ignores capitals in repo addresses.
        if (link.kind === "github" && e.app.countRecords("links",
            $dbx.exp("LOWER(url) = {:url} AND id != {:id}", { url: link.url.toLowerCase(), id: record.id })) > 0) {
            refuse({ code: "validation_not_unique", message: "Value must be unique." })
        }
    }

    if (link.kind) record.set("kind", link.kind)

    if (!record.getString("category")) {
        record.set("category", e.app.findFirstRecordByData("categories", "is_system", true).id)
    }
    refuseTagsFromAnotherCategory(e.app, record)

    e.next()
}, "links")
