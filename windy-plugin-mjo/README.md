# windy-plugin-mjo — MJO phase & forecast for Windy.com

A [Windy.com](https://www.windy.com) plugin for the **Madden–Julian Oscillation (MJO)**: where it
is now, how it has been behaving, and where two leading ensembles take it over the next 15 days.

**Install:** <https://windy-plugins.com/10306513/windy-plugin-mjo/1.1.3/plugin.min.js>
(published, public; awaiting release to the Windy plugin gallery) ·
latest build from this repo: <https://www.windy.com/dev/kauswai.github.io/MJO/plugin.js>
(log in to Windy first).

## Features

### Phase diagram
An interactive Wheeler–Hendon diagram (RMM1 × RMM2) with the 8 octants/phases, the weak‑MJO
unit circle and the four region labels (West. Hem. & Africa, Indian Ocean, Maritime Continent,
Western Pacific).

- Analysis track for the last 20–90 days (selectable), with the first of each month labelled.
- Hover any point for its date, phase, amplitude and RMM1/RMM2.
- Click a day to select it. For forecast days this also moves Windy's timeline.
- Click an octant to highlight that phase's region on the map.
- Scroll to zoom, drag to pan, double‑click (or ⟲) to reset. The default view fits the data.

### Current position on the map
The latest analysis (yesterday's daily mean) appears three ways:

- the phase badge and amplitude at the top of the pane;
- the white "now" dot in the diagram;
- on the **main Windy map**, the enhanced (green) and suppressed (orange) convective envelopes
  along the equator. They are dashed when the MJO is weak (amplitude < 1); click one for details.

The map follows **Windy's timeline**: scrub it and the envelope, member dots and diagram jump
to that day.

> Map positions are approximate. RMM gives only a phase angle, which is converted to the
> longitude of enhanced convection: phase 1 ≈ Africa, 2–3 Indian Ocean, 4–5 Maritime
> Continent, 6–7 West Pacific, 8 Western Hemisphere.

### Ensemble forecasts, up to 15 days

| | NOAA **GEFS** | **ECMWF ENS** |
| --- | --- | --- |
| Members | 31 (control + 30) | 50 perturbed |
| Run used | latest 00Z | latest 00Z or 12Z |
| Length | 16 days | 15 days |

- Switch between the two models above the diagram. The selected model drives:
  - the member trajectories (orange) and ensemble mean (yellow, numbered by day);
  - the spread cloud and the per‑phase member probabilities for the selected day;
  - the forecast track and member positions on the map;
  - the forecast part of the notes.
- **Compare** overlays the other model's ensemble mean (dashed blue).
- **Range** shows 7, 10 or 15 days. Days beyond 10 are drawn fainter: skill drops with
  lead time, so read them as tendencies rather than exact positions.
- The model choice, range and compare setting are remembered in the browser.

### Behaviour notes
Generated automatically at the bottom of the pane by [src/behaviour.ts](src/behaviour.ts):

- **Past week:** propagation speed and amplitude trend. Speed is measured as the rotation of
  the RMM phase angle, against the canonical 30–60‑day MJO cycle (6–12° per day, about 4–7½
  days per phase). The classes are stalling, slow, typical, fast, retrograding and weak.
- **Recent history:** active episodes (amplitude ≥ 1 for 5+ days) over the last 90 days,
  with dates, phases crossed and peak. Also any retrograde runs, and net progress around
  the cycle.
- **Forecast:** how the selected model's ensemble mean moves, how far its members agree,
  and whether the other model agrees on the same day.
- **Why it may be behaving this way:** only the explanations that fit the current state,
  each linked to the literature:
  - Kelvin‑wave interference;
  - Rossby waves and retrograde motion;
  - the Maritime Continent barrier;
  - Western Hemisphere speed‑up;
  - ENSO background state;
  - why the ensemble mean is damped.
- **Expert discussion:** the latest MJO paragraphs of NOAA CPC's weekly
  [Global Tropics Hazards Outlook](https://www.cpc.ncep.noaa.gov/products/precip/CWlink/ghaz/index.php),
  with its issue date. They are flagged if more than two weeks old. The text is a US
  government work, in the public domain.

### Other options
- The **official BoM RMM** series as a dashed overlay. It is lagged by 1–2 weeks, so it is
  mainly useful for comparison.
- **Phase regions** drawn on the map.
- *Data source* links to the hosted MJO feed and lets you reload it.

## How it works

```
┌──────────────── GitHub Actions (daily) ────────────────┐       ┌──── windy.com ────┐
│ pipeline/mjo_pipeline.py                               │       │ windy-plugin-mjo  │
│  • CPC blended OLR (NOAA PSL file server)              │       │  fetch mjo.json   │
│  • GEFS control analyses U850/U200 (AWS)               │──────▶│  phase diagram    │
│  • GEFS 31 members, 0–384 h, OLR/U850/U200 (AWS)       │ Pages │  map overlay      │
│  • ECMWF ENS 50 members, 0–360 h, ttr/U850/U200 (GCS)  │ (CORS)│  behaviour notes  │
│  • NOAA CPC MJO discussion, BoM official RMM           │       │                   │
│  • WH04 RMM projection → mjo.json (+ plugin.js)        │       │                   │
└────────────────────────────────────────────────────────┘       └───────────────────┘
```

No public service publishes ensemble RMM *numbers*: CPC, ECMWF and BoM only publish plots,
and the BoM file can't be read from a browser (no CORS). So the pipeline computes the index
itself:

1. Take 15°S–15°N means of OLR, U850 and U200 on 144 longitudes (2.5°).
2. Compute anomalies against the 1991–2020 daily climatology (mean + 3 harmonics).
3. Subtract the mean of the previous 120 days. For forecast days this window includes the
   earlier forecast days (Gottschalck et al. 2010).
4. Normalise and project onto the two combined RMM EOFs.
5. Calibrate linearly to the official BoM RMM (`pipeline/calibrate.py`).

Analysis winds come from the GEFS control analyses. The latest few days of OLR, not yet in
CPC's record (about a 4‑day lag), are filled with the GEFS control's 0–24 h OLR,
bias‑corrected over the previous 21 days. The same correction is applied to the GEFS
forecast OLR.

ECMWF ENS:

- **OLR:** the 24 h difference of accumulated top net thermal radiation (`ttr`).
- **Winds:** the mean of the 00Z and 12Z fields of each UTC day.
- **OLR bias:** removed against the CPC‑anchored GEFS mean on the first common day.
- **Longitudes:** ECMWF open‑data grids start at 180°E and are re‑centred on 0°E before
  reduction.

### Verification

| Check | Result |
| --- | --- |
| Calibration (NCEP R1 + CPC OLR vs BoM), 2023–2025 | r = 0.97 (RMM1) / 0.98 (RMM2) |
| Live analysis vs BoM official, 79 days (4 Oct 2026 run) | r = 0.98 / 0.97, RMSE 0.17 / 0.13, same phase on 94 % of active days |
| GEFS vs ECMWF ensemble means, day 0 (8 Dec 2026 run) | 0.05 apart in RMM space; about 0.5 apart by day 14 |

### Robustness
- **NOAA PSL rate limits:** PSL's OPeNDAP service throttles GitHub runners (HTTP 429). OLR
  and the climatology are therefore read from PSL's plain file server, using HTTP range
  requests through h5py/fsspec.
- **Committed climatology:** the static climatology is committed (`pipeline/climatology.npz`).
- **Caching:** observed OLR and GEFS analyses are cached (`actions/cache`), so a daily run
  fetches only new days. Forecast files are pruned after 3 days.
- **Retries and fallbacks:** downloads back off exponentially and honour `Retry-After`. If
  PSL is down, cached OLR plus a GEFS estimate are used.
- **Optional extras can't fail the run:** if ECMWF, CPC or BoM are unavailable, the run
  still publishes GEFS data.
- **Last good data stays live:** a failed run leaves the previous `mjo.json` on Pages.

## Setup

### 1. Publish the data (GitHub Pages)

The workflows live at the repository root (`.github/workflows/`) and run inside
`windy-plugin-mjo/`.

1. The repository must be **public**, because GitHub Pages on free accounts requires it.
2. Go to *Settings → Pages → Build and deployment → Source* and choose **GitHub Actions**.
3. Go to *Actions → update-mjo-data → Run workflow*. After that it runs daily at 06:40 and
   13:40 UTC.
   - The first run downloads a few GB from AWS and Google Cloud; later runs use the cache
     and take a few minutes.
   - A push to the plugin source rebuilds `plugin.js` and keeps the current data.
4. The data is then at <https://kauswai.github.io/MJO/mjo.json>. That is already the
   plugin's `DEFAULT_DATA_URL` ([src/mjo.ts](src/mjo.ts)).

### 2. Build and review the plugin

Run `npm install` and `npm run build` to check the bundle. To review the hosted build,
open [MJO in Windy](https://www.windy.com/dev/kauswai.github.io/MJO/plugin.js).
The plugin always uses the hosted feed, including after a previous development install.

On Windows, use `npm run build:win` instead of `npm run build`. `@swc/core` is pinned to
1.15.47 in `package.json` overrides, because 1.16 fails to load its native binary on some
Windows setups.

### 3. Publish the plugin to Windy

1. Create a *Windy Plugins API* key at <https://api.windy.com/keys>. Add it as the
   repository secret `WINDY_API_KEY`.
2. Bump `version` in [src/pluginConfig.ts](src/pluginConfig.ts); every upload needs a new
   version.
3. Run *Actions → publish-plugin*. The log prints the `installUrl`.
4. For release to all users, post that URL in Windy's
   [List of Finished Windy Plugins](https://community.windy.com/topic/31066/list-of-finished-windy-plugins-v42)
   thread.

`private: true` in the config keeps an upload out of the gallery. An optional
`src/screenshot.jpg` is shown on the gallery card.

## Files

| File | Purpose |
| --- | --- |
| `src/plugin.svelte` | pane: status, model/range controls, day slider, options |
| `src/PhaseDiagram.svelte` | interactive RMM phase diagram |
| `src/mapLayer.ts` | envelopes, tracks and member dots on the Windy (Leaflet GL) map |
| `src/behaviour.ts`, `src/BehaviourNotes.svelte` | behaviour notes, reasons, CPC discussion |
| `src/mjo.ts` | data types, loading, phase/longitude helpers |
| `pipeline/mjo_pipeline.py` | daily job → `mjo.json` |
| `pipeline/calibrate.py` | fits `calibration.json` against BoM RMM (run once) |
| `pipeline/calibration.json` | fitted 2×2 matrix (EOF projections → RMM) |
| `pipeline/climatology.npz` | 1991–2020 daily climatology (15°S–15°N) |
| `../.github/workflows/update-mjo-data.yml` | schedule, data + `plugin.js` → GitHub Pages |
| `../.github/workflows/publish-plugin.yml` | upload to windy-plugins.com |

```bash
pip install -r pipeline/requirements.txt
```
```bash
python pipeline/mjo_pipeline.py --out public/mjo.json --cache .cache
```

Pipeline options: `--workers N` (parallel downloads), `--ecmwf-members N` (0 skips ECMWF).

### `mjo.json`

| Key | Contents |
| --- | --- |
| `analysis.days[]` | `{d, x: RMM1, y: RMM2}`, last 90 days |
| `bom.days[]` | official BoM RMM (same shape) |
| `forecasts.gefs`, `forecasts.ecmwf` | `{model, init, dates[], memberNames[], members[member][day] = [RMM1, RMM2], mean[day]}` |
| `forecast` | the GEFS entry again, for plugin versions before 1.1.0 |
| `commentary` | `{source, url, issued, valid, paragraphs[]}` from NOAA CPC (may be `null`) |

## Data sources & credits

- NOAA/NCEP **GEFS**, via the [NOAA Open Data Dissemination program on AWS](https://registry.opendata.aws/noaa-gefs/).
- **ECMWF IFS ENS** [open data](https://www.ecmwf.int/en/forecasts/datasets/open-data), © ECMWF,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Read from the Google Cloud mirror.
- NOAA **CPC blended OLR** and the NCEP/NCAR reanalysis climatology, from NOAA PSL.
- NOAA CPC **Global Tropics Hazards Outlook** discussion (public domain).
- Official RMM series: Australian Bureau of Meteorology.
- RMM EOFs: [`pyMTDG`](https://github.com/MJO-Teleconnection-Diagnostics/pyMTDG) `MJO/ceof.nc`.
  It is downloaded at run time, not redistributed.

References:

- Wheeler & Hendon (2004), *Mon. Wea. Rev.* 132, 1917–1932: the RMM index.
- Gottschalck et al. (2010), *BAMS* 91, 1247–1258: RMM forecasts.
- Zhang (2005), *Rev. Geophys.* 43, RG2003: MJO review.
- Kiladis et al. (2009), *Rev. Geophys.* 47, RG2003: convectively coupled equatorial waves.
- Zhang & Ling (2017), *J. Climate* 30, 3439–3459: Maritime Continent barrier.
- Hendon & Salby (1994), *J. Atmos. Sci.* 51, 2225–2237: MJO life cycle.

## Changelog

- **1.1.4** (Dec 2026): security: hover boxes show data as plain text instead of HTML, map tooltips are escaped, links from the data must be https, dev server only reachable from this computer. Fixes: CPC notes no longer report Kelvin waves or El Niño / La Niña when the text says they are absent, ended or only possible; map tooltips name ensemble members correctly for ECMWF.
- **1.1.3** (Dec 2026): fixed the pane not opening when Windy opens the plugin before its map is ready (it now waits for the map); always loads the hosted data, ignoring old saved dev URLs.
- **1.1.2** (Dec 2026): gallery screenshot; code licensed GPL-3.0-or-later.
- **1.1.1** (Dec 2026): published as public.
- **1.1.0** (Dec 2026):
  - ECMWF ENS (50 members) alongside GEFS, with a model switch and compare overlay.
  - Forecasts extended to 15 days, with a 7/10/15‑day range selector.
  - Behaviour notes with literature reasons and the NOAA CPC discussion.
- **1.0.x** (Oct–Nov 2026):
  - First release: phase diagram, map envelope, GEFS forecast to 7 days, timeline sync.
  - Fixed the Leaflet GL tooltip crash.
  - Pipeline hardened against NOAA PSL rate limits.
  - `plugin.js` served on GitHub Pages.

## Licence

- **Code** (the plugin, the Python pipeline and the workflows): © 2026 Kauswai, licensed
  under the [GNU General Public License v3.0 or later](../LICENSE). You may use, change and
  share it, but a distributed modified version must also be released under the GPL with its
  source.
- **Data** (`mjo.json` and the files the pipeline downloads) is **not** covered by the GPL.
  Each source keeps its own terms: ECMWF open data is CC BY 4.0 (credit ECMWF), NOAA data
  and CPC text are US public domain, and the BoM RMM series and the pyMTDG EOFs follow
  their owners' terms.
