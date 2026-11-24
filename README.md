# MJO

Windy.com plugin showing the Madden–Julian Oscillation: interactive RMM phase diagram,
current MJO position on the map and the GEFS 31-member ensemble forecast up to 7 days.

- Plugin + data pipeline: [windy-plugin-mjo/](windy-plugin-mjo/README.md)
- Daily data: <https://kauswai.github.io/MJO/mjo.json> (built by `.github/workflows/update-mjo-data.yml`)

## Install in Windy (no local server)

Log in to Windy, then open:

**<https://www.windy.com/dev/kauswai.github.io/MJO/plugin.js>**

Windy installs the plugin to your account and opens it. It stays in your Windy menu and
loads the latest build from GitHub Pages each time. A push to the plugin source rebuilds
`plugin.js` on Pages (`update-mjo-data.yml`; on a push the data is kept, not recomputed). `npm start` + `windy.com/dev/localhost:9999/plugin.js` is only needed while developing.
