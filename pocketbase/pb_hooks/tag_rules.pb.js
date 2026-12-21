/// <reference path="../pb_data/types.d.ts" />

// A model hook, so this also applies to superusers working in the admin UI.
onRecordValidate((e) => {
    // Before the field checks, so a name of only spaces counts as blank.
    e.record.set("name", e.record.getString("name").trim())
    e.next()
}, "tags")

// A request hook, which covers the API and the admin UI but not the server's own saves:
// deleting a category moves its tags to Uncategorised.
onRecordUpdateRequest((e) => {
    if (e.record.getString("category") !== e.record.original().getString("category")) {
        throw new BadRequestError("A tag's category cannot be changed.")
    }

    e.next()
}, "tags")
