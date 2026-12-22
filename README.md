# MJO

Windy.com plugin for the Madden–Julian Oscillation. It shows:

- an interactive RMM phase diagram;
- the current MJO position on the map, following Windy's timeline;
- GEFS (31‑member) and ECMWF (50‑member) ensemble forecasts up to 15 days;
- automatic notes on how the MJO is behaving, with sources and NOAA CPC's weekly
  discussion.

- Plugin, data pipeline and full documentation: [windy-plugin-mjo/](windy-plugin-mjo/README.md)
- Daily data: <https://kauswai.github.io/MJO/mjo.json> (built by `.github/workflows/update-mjo-data.yml`)

## Install in Windy

**Published version (1.1.4, public):**
<https://windy-plugins.com/10306513/windy-plugin-mjo/1.1.4/plugin.min.js>

**Latest build from this repo:** log in to Windy, then open
**<https://www.windy.com/dev/kauswai.github.io/MJO/plugin.js>**.

- Windy installs the plugin to your account and opens it. It stays in your Windy menu and
  loads the latest build from GitHub Pages each time.
- A push to the plugin source rebuilds `plugin.js` on Pages (`update-mjo-data.yml`); on a
  push the data is kept, not recomputed.
- If a previous review install points to a local server, remove it from Windy and install the hosted build above.

## Licence

- **Code** (the plugin, the Python pipeline and the workflows): © 2026 Kauswai, licensed
  under the [GNU General Public License v3.0 or later](LICENSE). You may use, change and
  share it, but a distributed modified version must also be released under the GPL with its
  source.
- **Data** (`mjo.json` and the files the pipeline downloads) is **not** covered by the GPL.
  Each source keeps its own terms: ECMWF open data is CC BY 4.0 (credit ECMWF), NOAA data
  and CPC text are US public domain, and the BoM RMM series and the pyMTDG EOFs follow
  their owners' terms.
