/// <reference path="../pb_data/types.d.ts" />

// The "Update GitHub stats" button. Nothing runs on a schedule.
// The token goes to GitHub only: never to the browser or a log.

routerAdd("POST", "/api/kb/refresh", (e) => {
    // Each hook runs in its own scope, so helpers are loaded inside it.
    const { refreshLinks, secondsToWait } = require(`${__hooks}/lib/github.js`)
    const token = $os.getenv("GITHUB_TOKEN")
    const memory = $app.store()

    // Checked and set in one step, so two refreshes cannot both start.
    let free = false
    memory.setFunc("kbRefreshRunning", (running) => {
        free = !running
        return true
    })
    if (!free) return e.json(409, { message: "A refresh is already running." })

    try {
        const wait = secondsToWait(memory.get("kbRefreshStartedAt"), Date.now())
        if (wait > 0) return e.json(429, { message: `Wait ${wait} seconds before refreshing again.` })
        memory.set("kbRefreshStartedAt", Date.now())

        if (!token) return e.json(503, { message: "The GitHub token isn't set up on the server." })

        const links = $app.findAllRecords("links", $dbx.hashExp({ kind: "github" })).map((record) => ({
            id: record.id,
            title: record.getString("title"),
            url: record.getString("url"),
            stats_updated_at: record.getString("stats_updated_at"),
        }))

        const summary = refreshLinks(links, {
            send: (payload) => {
                const response = $http.send({
                    method: "POST",
                    url: "https://api.github.com/graphql",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json",
                        "User-Agent": "stats-client",
                    },
                    body: JSON.stringify(payload),
                    timeout: 20,
                })
                let json = null
                try {
                    json = JSON.parse(toString(response.body))
                } catch (error) {
                    // Not JSON, for example an error page. The status says enough.
                }
                return { status: response.statusCode, headers: response.headers, json }
            },
            // Read again inside a transaction, so notes saved while GitHub was answering are kept.
            save: (link, fields) => {
                let saved = false
                $app.runInTransaction((txApp) => {
                    const record = txApp.findAllRecords("links", $dbx.hashExp({ id: link.id }))[0]
                    if (!record || record.getString("url") !== link.url) return
                    Object.keys(fields).forEach((field) => record.set(field, fields[field]))
                    txApp.save(record)
                    saved = true
                })
                return saved
            },
            pause: (milliseconds) => sleep(milliseconds),
            now: () => Date.now(),
        })

        // Counts only: no addresses, replies or token.
        const { due, updated, no_releases: noReleases, not_found: notFound, errors } = summary
        console.log(`GitHub stats refresh: due=${due} updated=${updated} no_releases=${noReleases} ` +
            `not_found=${notFound} errors=${errors}`)
        return e.json(200, summary)
    } finally {
        memory.set("kbRefreshRunning", false)
    }
}, $apis.requireAuth())
