/// <reference path="../pb_data/types.d.ts" />

// A model hook, so this also applies to superusers working in the admin UI.

onRecordValidate((e) => {
    if (!/^https?:\/\//i.test(e.record.getString("url"))) {
        throw new BadRequestError("Only http and https links can be saved.", {
            url: new ValidationError("validation_not_web_url", "Only http and https links can be saved."),
        })
    }

    e.next()
}, "links")
