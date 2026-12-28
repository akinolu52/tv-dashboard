# TV dashboard

A full-screen weather dashboard for a TV browser, with animated backgrounds,
today's tasks, a note, a word of the day and messages sent from a phone.

- `index.html` runs on the TV. Pick a city in Settings.
- `send.html` runs on the phone. Enter the code shown in the TV's Settings.

Weather comes from [Open-Meteo](https://open-meteo.com/). Phone messages pass
through the public [ntfy.sh](https://ntfy.sh/) relay: anyone who has the code
can read and send them, so don't send anything sensitive. Messages sent while
the TV is off are only picked up if the relay still holds them (about 12 hours
by default). Tasks, the note, the city and the code are kept in the TV
browser's local storage.

Run locally with `python -m http.server 8000`, then open
`http://localhost:8000/`.

## Run as a TV app with TizenBrew

[TizenBrew](https://github.com/reisxd/TizenBrew) is a third-party tool for
Samsung TVs. With this repository public, add the module
`gh/akinolu52/tv-dashboard`. The phone page still needs GitHub Pages.
