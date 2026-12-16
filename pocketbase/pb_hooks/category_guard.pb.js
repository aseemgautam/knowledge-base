/// <reference path="../pb_data/types.d.ts" />

// Model hooks, so these also apply to superusers working in the admin UI.

onRecordCreate((e) => {
    // The first one must be allowed, because the migration creates it.
    if (e.record.getBool("is_system") &&
        e.app.countRecords("categories", $dbx.hashExp({ is_system: true })) > 0) {
        throw new BadRequestError("Only Uncategorised can have is_system set.")
    }

    e.next()
}, "categories")

onRecordUpdate((e) => {
    const before = e.record.original()

    if (before.getBool("is_system") !== e.record.getBool("is_system")) {
        throw new BadRequestError("The is_system setting of a category cannot be changed.")
    }
    if (before.getBool("is_system") && before.getString("name") !== e.record.getString("name")) {
        throw new BadRequestError("Uncategorised cannot be renamed.")
    }

    e.next()
}, "categories")

onRecordDelete((e) => {
    if (e.record.getBool("is_system")) {
        throw new BadRequestError("Uncategorised cannot be deleted.")
    }

    // One transaction, so nothing is moved if the delete fails.
    const originalApp = e.app
    try {
        originalApp.runInTransaction((txApp) => {
            e.app = txApp

            const fallback = txApp.findFirstRecordByData("categories", "is_system", true)
            // Tags first: a link or note is refused while its tags are in another category.
            for (const collection of ["tags", "links", "notes"]) {
                txApp.findAllRecords(collection, $dbx.hashExp({ category: e.record.id })).forEach((record) => {
                    record.set("category", fallback.id)
                    txApp.save(record)
                })
            }

            e.next()
        })
    } finally {
        e.app = originalApp
    }
}, "categories")
