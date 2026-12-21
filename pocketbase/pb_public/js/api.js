// Every PocketBase call lives here.

const pb = new window.PocketBase(window.location.origin)

// Loading again must not cancel a request that is still running.
pb.autoCancellation(false)

export function isSignedIn() {
    return pb.authStore.isValid
}

// Also fires when another tab signs out, or the server rejects the saved session.
export function onSessionChange(callback) {
    pb.authStore.onChange(() => callback(pb.authStore.isValid))
}

export async function signIn(email, password) {
    await pb.collection("users").authWithPassword(email, password)
}

export function signOut() {
    pb.authStore.clear()
}

// Renews the saved session and drops it if the server no longer accepts it.
// Any other failure keeps it: loading the data then reports the problem.
export async function refreshSession() {
    try {
        await pb.collection("users").authRefresh()
    } catch (error) {
        if ([401, 403, 404].includes(error.status)) signOut()
    }
}

export function listCategories() {
    return pb.collection("categories").getFullList({ sort: "sort_order,name" })
}

export function listLinks() {
    return pb.collection("links").getFullList({ sort: "-created" })
}

// Resolves to the link as the server saved it: tidied, with its kind and category filled in.
export function createLink(fields) {
    return pb.collection("links").create(fields)
}

export function updateLink(id, fields) {
    return pb.collection("links").update(id, fields)
}

export function deleteLink(id) {
    return pb.collection("links").delete(id)
}

export function listNotes() {
    return pb.collection("notes").getFullList({ sort: "-created" })
}

// Resolves to the note as the server saved it: trimmed, with its source tidied and category filled in.
export function createNote(fields) {
    return pb.collection("notes").create(fields)
}

export function updateNote(id, fields) {
    return pb.collection("notes").update(id, fields)
}

export function deleteNote(id) {
    return pb.collection("notes").delete(id)
}

export function listTags() {
    return pb.collection("tags").getFullList()
}

export function createTag(fields) {
    return pb.collection("tags").create(fields)
}

export function renameTag(id, name) {
    return pb.collection("tags").update(id, { name })
}

export function deleteTag(id) {
    return pb.collection("tags").delete(id)
}

// Fetches GitHub stats for the repos that are due. Resolves to counts of what happened.
export function refreshStats() {
    return pb.send("/api/kb/refresh", { method: "POST" })
}
