# TV dashboard

A full-screen weather dashboard for a TV browser, with animated backgrounds,
today's tasks, a note, a word of the day and messages sent from a phone.

- `index.html` runs on the TV. Pick a city in Settings.
- `send.html` runs on the phone. Enter the code shown in the TV's Settings.

Weather comes from [Open-Meteo](https://open-meteo.com/). Phone messages are
encrypted with a key made from the TV code and pass through two free public
MQTT relays (EMQX and HiveMQ). Tasks and the note are kept on the relay for the
TV to pick up, though public relays don't guarantee it; messages only arrive
while the dashboard is open. Photo credits are in `CREDITS.md`.

Run locally with `python -m http.server 8000`, then open
`http://localhost:8000/`.

## Run as a TV app with TizenBrew

[TizenBrew](https://github.com/reisxd/TizenBrew) is a third-party tool for
Samsung TVs. With this repository public, add the module
`gh/akinolu52/tv-dashboard`. The phone page still needs GitHub Pages.
