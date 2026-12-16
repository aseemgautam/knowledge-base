function refuseTagsFromAnotherCategory(app, record) {
    const ids = record.getStringSlice("tags")
    if (!ids.length) return

    // A tag that does not exist is left to the field's own check.
    const category = record.getString("category")
    if (app.findRecordsByIds("tags", ids).every((tag) => tag.getString("category") === category)) return

    const message = "Choose tags from the same category."
    throw new BadRequestError(message, { tags: new ValidationError("validation_tag_category", message) })
}

module.exports = { refuseTagsFromAnotherCategory }
