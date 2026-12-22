/**
 * Plain-language notes on how the MJO is behaving: propagation speed (stalling, slow,
 * typical, fast, retrograding), amplitude trend, the recent history of active episodes,
 * what the GEFS / ECMWF ensembles expect, and the physical reasons usually given for such
 * behaviour (with literature sources).
 */
import { PHASE_REGIONS, amplitude, formatDate, isActive, phaseAngle, phaseOf } from './mjo';

import type { Forecast, MjoData, MjoState, RmmDay } from './mjo';

export interface Source {
    label: string;
    url: string;
}

export interface Reason {
    title: string;
    text: string;
    sources: Source[];
}

export interface BehaviourNotes {
    recent: string[];
    history: string[];
    forecast: string[];
    reasons: Reason[];
}

export type Motion = 'retrograding' | 'stalling' | 'slow' | 'typical' | 'fast' | 'weak';

const SRC = {
    wh04: {
        label: 'Wheeler & Hendon 2004, Mon. Wea. Rev.',
        url: 'https://doi.org/10.1175/1520-0493(2004)132%3C1917:AARMMI%3E2.0.CO;2',
    },
    zhang05: { label: 'Zhang 2005, Rev. Geophys.', url: 'https://doi.org/10.1029/2004RG000158' },
    kiladis09: {
        label: 'Kiladis et al. 2009, Rev. Geophys.',
        url: 'https://doi.org/10.1029/2008RG000266',
    },
    zhangLing17: {
        label: 'Zhang & Ling 2017, J. Climate',
        url: 'https://doi.org/10.1175/JCLI-D-16-0614.1',
    },
    hendonSalby94: {
        label: 'Hendon & Salby 1994, J. Atmos. Sci.',
        url: 'https://doi.org/10.1175/1520-0469(1994)051%3C2225:TLCOTM%3E2.0.CO;2',
    },
    gottschalck10: {
        label: 'Gottschalck et al. 2010, BAMS',
        url: 'https://doi.org/10.1175/2010BAMS2816.1',
    },
} satisfies Record<string, Source>;

/** Window (days) used for the "recent" propagation speed */
const RECENT_DAYS = 7;

/** Signed change of phase angle from a to b, -180..180 (positive = anticlockwise = eastward) */
const angleStep = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
    ((phaseAngle(b.x, b.y) - phaseAngle(a.x, a.y) + 540) % 360) - 180;

/**
 * Speed classes in degrees of phase angle per day. The canonical MJO period is 30-60 days
 * (Madden & Julian 1994; Zhang 2005), i.e. 6-12 deg/day or 3.75-7.5 days per phase.
 */
export function classifySpeed(degPerDay: number, meanAmp: number): Motion {
    if (meanAmp < 1) {
        return 'weak';
    }
    if (degPerDay < -3) {
        return 'retrograding';
    }
    if (degPerDay < 3) {
        return 'stalling';
    }
    if (degPerDay < 6) {
        return 'slow';
    }
    if (degPerDay <= 12) {
        return 'typical';
    }
    return 'fast';
}

const MOTION_TEXT: Record<Motion, string> = {
    retrograding: 'moving backwards (westward, clockwise on the diagram)',
    stalling: 'nearly stationary (stalling)',
    slow: 'propagating slowly eastward',
    typical: 'propagating eastward at a typical MJO pace',
    fast: 'propagating unusually fast eastward',
    weak: 'weak / incoherent',
};

interface Segment {
    degPerDay: number;
    ampChange: number;
    meanAmp: number;
    motion: Motion;
    maxJump: number;
    phases: number[];
}

/** Propagation statistics over consecutive daily states */
function segment(states: { x: number; y: number }[]): Segment | null {
    if (states.length < 2) {
        return null;
    }
    let total = 0;
    let maxJump = 0;
    for (let i = 1; i < states.length; i++) {
        const step = angleStep(states[i - 1], states[i]);
        total += step;
        maxJump = Math.max(maxJump, Math.abs(step));
    }
    const amps = states.map(s => amplitude(s.x, s.y));
    const meanAmp = amps.reduce((a, b) => a + b, 0) / amps.length;
    const degPerDay = total / (states.length - 1);
    return {
        degPerDay,
        ampChange: amps[amps.length - 1] - amps[0],
        meanAmp,
        motion: classifySpeed(degPerDay, meanAmp),
        maxJump,
        phases: compressPhases(states.map(s => phaseOf(s.x, s.y))),
    };
}

function compressPhases(phases: number[]): number[] {
    return phases.filter((p, i) => i === 0 || p !== phases[i - 1]);
}

const phaseList = (phases: number[]) => phases.join(' → ');

function speedText(degPerDay: number): string {
    if (Math.abs(degPerDay) < 0.5) {
        return 'about 0° per day';
    }
    const perPhase = 45 / Math.abs(degPerDay);
    const days = perPhase >= 20 ? '20+' : perPhase.toFixed(1);
    return `${Math.abs(degPerDay).toFixed(1)}° of phase angle per day (≈ ${days} days per phase)`;
}

function ampTrendText(change: number): string {
    if (change > 0.25) {
        return `strengthening (amplitude +${change.toFixed(2)})`;
    }
    if (change < -0.25) {
        return `weakening (amplitude ${change.toFixed(2)})`;
    }
    return 'roughly steady in amplitude';
}

interface Episode {
    start: RmmDay;
    end: RmmDay;
    days: RmmDay[];
}

/** Runs of active days (amplitude >= 1), bridging dips of up to `gap` days */
function activeEpisodes(days: RmmDay[], gap = 2): Episode[] {
    const out: Episode[] = [];
    let cur: RmmDay[] = [];
    let quiet = 0;
    for (const d of days) {
        if (isActive(d.x, d.y)) {
            cur.push(d);
            quiet = 0;
        } else if (cur.length) {
            quiet++;
            if (quiet > gap) {
                out.push({ start: cur[0], end: cur[cur.length - 1], days: cur });
                cur = [];
                quiet = 0;
            } else {
                cur.push(d);
            }
        }
    }
    if (cur.length) {
        // drop the trailing quiet days that were provisionally kept
        while (cur.length && !isActive(cur[cur.length - 1].x, cur[cur.length - 1].y)) {
            cur.pop();
        }
        out.push({ start: cur[0], end: cur[cur.length - 1], days: cur });
    }
    return out.filter(e => e.days.length >= 5);
}

/** Longest run (>= minDays) of consecutive westward steps while the MJO is not weak */
function lastRetrogression(days: RmmDay[], minDays = 4): { from: RmmDay; to: RmmDay } | null {
    let best: { from: RmmDay; to: RmmDay } | null = null;
    let runStart = -1;
    for (let i = 1; i <= days.length; i++) {
        const back = i < days.length && angleStep(days[i - 1], days[i]) < -2;
        if (back && runStart < 0) {
            runStart = i - 1;
        }
        if (!back && runStart >= 0) {
            if (i - 1 - runStart >= minDays) {
                const run = days.slice(runStart, i);
                const meanAmp = run.reduce((a, d) => a + amplitude(d.x, d.y), 0) / run.length;
                if (meanAmp >= 0.8) {
                    best = { from: days[runStart], to: days[i - 1] };
                }
            }
            runStart = -1;
        }
    }
    return best;
}

/** Split text into sentences for clause-level negation checks */
const sentences = (text: string): string[] => text.split(/(?<=[.!?])\s+/);

/** True if CPC discussion notes active Kelvin-wave activity (ignoring negated mentions) */
export function detectCpcKelvin(text: string): boolean {
    return sentences(text).some(
        s =>
            /\bKelvin\b/i.test(s) &&
            !/\b(?:no|not|lack(?:ing)?|absent|absence of|little|without|diminish(?:ed|ing)?|dissipat(?:ed|ing)?)\b[^.;]{0,40}\bKelvin\b/i.test(
                s,
            ),
    );
}

/** Detect an ongoing El Niño / La Niña mention in CPC text, skipping neutral / watch / decay phrasing */
export function detectCpcEnso(text: string): 'El Niño' | 'La Niña' | null {
    const active: ('El Niño' | 'La Niña')[] = [];
    for (const s of sentences(text)) {
        if (/\bENSO[- ]neutral\b/i.test(s)) {
            continue;
        }
        const negOrNonActive =
            /\b(?:not|no longer|following|after|end(?:ed|ing)? of|decay(?:ed|ing)? of|demise of|transition(?:ing)? (?:away from|out of|from)|watch|potential|possible|odds|chance|favou?r(?:ed|s|ing)?)\b/i;
        if (negOrNonActive.test(s) && !/\b(?:ongoing|current(?:ly)?|present(?:ly)?|continu(?:es|ing)|advisory|in place)\b/i.test(s)) {
            continue;
        }
        if (/El Ni[nñ]o/i.test(s)) {
            active.push('El Niño');
        }
        if (/La Ni[nñ]a/i.test(s)) {
            active.push('La Niña');
        }
    }
    return active.length === 1 ? active[0] : active[0] || null;
}

const fmtPhase = (s: { x: number; y: number }) =>
    `phase ${phaseOf(s.x, s.y)} (${PHASE_REGIONS[phaseOf(s.x, s.y)]})`;

export function analyseBehaviour(data: MjoData, timeline: MjoState[], other: Forecast | null = null): BehaviourNotes {
    const notes: BehaviourNotes = { recent: [], history: [], forecast: [], reasons: [] };
    const days = data.analysis.days;
    if (days.length < RECENT_DAYS + 1) {
        return notes;
    }
    const latest = days[days.length - 1];
    const latestAmp = amplitude(latest.x, latest.y);

    // ---- recent week
    const recent = segment(days.slice(-(RECENT_DAYS + 1)))!;
    if (recent.motion === 'weak') {
        notes.recent.push(
            `Over the past ${RECENT_DAYS} days the MJO has been weak (mean amplitude ${recent.meanAmp.toFixed(2)}), ` +
                'so its phase changes mostly reflect other tropical waves or noise rather than true MJO propagation.',
        );
    } else {
        notes.recent.push(
            `Over the past ${RECENT_DAYS} days the MJO has been ${MOTION_TEXT[recent.motion]}: ` +
                `${recent.degPerDay < 0 ? '−' : ''}${speedText(recent.degPerDay)}, through phases ${phaseList(recent.phases)}. ` +
                'A typical MJO completes a cycle in 30–60 days (≈ 4–7½ days per phase).',
        );
    }
    notes.recent.push(
        `It is ${ampTrendText(recent.ampChange)} and now ${isActive(latest.x, latest.y) ? 'active' : 'weak'} ` +
            `in ${fmtPhase(latest)} with amplitude ${latestAmp.toFixed(2)} (${formatDate(latest.d)}).`,
    );

    // ---- history (the analysis window, ~90 days)
    const episodes = activeEpisodes(days);
    const span = `${formatDate(days[0].d)}–${formatDate(latest.d)}`;
    if (!episodes.length) {
        notes.history.push(`The MJO has stayed weak (inside the unit circle) for the whole period ${span}.`);
    } else {
        notes.history.push(
            `${episodes.length} active MJO episode${episodes.length > 1 ? 's' : ''} (amplitude ≥ 1 for 5+ days) in ${span}.`,
        );
        const ep = episodes[episodes.length - 1];
        const peak = ep.days.reduce((a, b) => (amplitude(b.x, b.y) > amplitude(a.x, a.y) ? b : a));
        const seg = segment(ep.days)!;
        const ongoing = ep.end.d === latest.d;
        notes.history.push(
            `${ongoing ? 'Current' : 'Most recent'} episode: ${formatDate(ep.start.d)}–${ongoing ? 'now' : formatDate(ep.end.d)} ` +
                `(${ep.days.length} days), phases ${phaseList(seg.phases)}, peak amplitude ${amplitude(peak.x, peak.y).toFixed(2)} ` +
                `in phase ${phaseOf(peak.x, peak.y)} on ${formatDate(peak.d)}; ` +
                `${seg.phases.some((ph, i) => i > 0 && (ph - seg.phases[i - 1] + 8) % 8 > 4) ? 'net ' : 'average '}` +
                `speed ${seg.degPerDay < 0 ? '−' : ''}${speedText(seg.degPerDay)}.`,
        );
        if (!ongoing) {
            const quietDays = days.length - 1 - days.indexOf(ep.end);
            notes.history.push(`The MJO has been weak for ${quietDays} days since that episode ended.`);
        }
    }
    const back = lastRetrogression(days);
    if (back) {
        notes.history.push(
            `It retrograded (moved westward) from ${fmtPhase(back.from)} back to ${fmtPhase(back.to)} ` +
                `between ${formatDate(back.from.d)} and ${formatDate(back.to.d)}.`,
        );
    }
    let netTurn = 0;
    for (let i = 1; i < days.length; i++) {
        netTurn += angleStep(days[i - 1], days[i]);
    }
    notes.history.push(
        `Net progress over the period: ${netTurn >= 0 ? '' : '−'}${Math.abs(netTurn / 360).toFixed(2)} of a full cycle ` +
            `(${Math.round(netTurn)}°) in ${days.length - 1} days` +
            (netTurn > 0 ? ` — equivalent to a ${Math.round((360 * (days.length - 1)) / netTurn)}-day period.` : '.'),
    );

    // ---- forecast (ensemble mean of the selected model, compared with the other one)
    const fc = timeline.filter(s => s.kind === 'forecast');
    const fcSeg = segment([latest, ...fc]);
    let fcMotion: Motion | null = null;
    if (fcSeg && fc.length) {
        const last = fc[fc.length - 1];
        const lead = data.forecast.dates.indexOf(last.date);
        fcMotion = fcSeg.motion;
        notes.forecast.push(
            `${data.forecast.model} ensemble mean to ${formatDate(last.date)} (day +${lead}): ${MOTION_TEXT[fcSeg.motion]}` +
                (fcSeg.motion === 'weak' ? '' : ` at ${speedText(fcSeg.degPerDay)}`) +
                `, ${ampTrendText(fcSeg.ampChange)}, ending in ${fmtPhase(last)}.`,
        );
        if (last.members?.length) {
            const counts = new Array(9).fill(0);
            let weak = 0;
            for (const [x, y] of last.members) {
                counts[phaseOf(x, y)]++;
                if (!isActive(x, y)) {
                    weak++;
                }
            }
            const top = counts.indexOf(Math.max(...counts));
            const share = counts[top] / last.members.length;
            const agreement = share >= 0.7 ? 'high' : share >= 0.45 ? 'moderate' : 'low';
            notes.forecast.push(
                `Member agreement is ${agreement}: ${Math.round(share * 100)}% of the ${last.members.length} members end in phase ${top}` +
                    (weak ? `, ${Math.round((weak / last.members.length) * 100)}% end weak.` : '.'),
            );
        }
        const j = other ? other.dates.indexOf(last.date) : -1;
        if (other && j >= 0) {
            const [ox, oy] = other.mean[j];
            const o = { x: ox, y: oy };
            const apart = Math.abs(angleStep(last, o));
            const weakEither = !isActive(last.x, last.y) || !isActive(ox, oy);
            const verdict = weakEither
                ? 'at least one keeps the MJO weak, so the phases are uncertain'
                : apart <= 30
                  ? 'the two ensembles agree'
                  : apart <= 75
                    ? `they differ by about ${apart <= 52 ? 'one phase' : 'one to two phases'}`
                    : 'the two ensembles disagree substantially';
            notes.forecast.push(
                `${other.model} mean on the same day: ${fmtPhase(o)}, amplitude ${amplitude(ox, oy).toFixed(2)} — ${verdict}.`,
            );
        }
    }

    // ---- possible reasons
    const reasons = notes.reasons;
    const phaseNow = phaseOf(latest.x, latest.y);
    const motions = [recent.motion, fcMotion];
    const inMC = (p: number) => p === 4 || p === 5;

    const cpcText = (data.commentary?.paragraphs || []).join(' ');
    const cpcKelvin = detectCpcKelvin(cpcText);
    if (motions.includes('fast') || (recent.motion !== 'weak' && recent.maxJump > 25) || cpcKelvin) {
        reasons.push({
            title: 'Kelvin-wave interference',
            text:
                'Convectively coupled Kelvin waves travel eastward at roughly 15–20 m/s, about three times faster ' +
                'than the MJO (~5 m/s). When one passes through the MJO envelope it projects onto the RMM index and ' +
                'makes the MJO look like it is racing ahead or jumping between phases.',
            sources: cpcKelvin
                ? [{ label: 'NOAA CPC discussion (cites Kelvin waves)', url: data.commentary!.url }, SRC.kiladis09]
                : [SRC.kiladis09, SRC.wh04],
        });
    }
    if (motions.includes('fast') && (phaseNow === 8 || phaseNow === 1)) {
        reasons.push({
            title: 'Western Hemisphere speed-up',
            text:
                'Over the eastern Pacific and Atlantic the MJO’s convection usually dies out and its circulation ' +
                'signal continues as a faster, largely dry wave, so phases 8 → 1 are often crossed quickly.',
            sources: [SRC.hendonSalby94, SRC.zhang05],
        });
    }
    if (motions.includes('retrograding') || back) {
        reasons.push({
            title: 'Westward (retrograde) motion',
            text:
                'The MJO itself propagates eastward. Apparent westward motion usually means the index is dominated ' +
                'by westward-moving equatorial Rossby waves or other noise while the MJO signal is weak, or that the ' +
                'MJO broke down and a new event is starting further west.',
            sources: [SRC.kiladis09, SRC.wh04],
        });
    }
    const mcStall =
        (inMC(phaseNow) && (recent.motion === 'stalling' || recent.motion === 'slow' || recent.ampChange < -0.25)) ||
        (back !== null && inMC(phaseOf(back.from.x, back.from.y)));
    if (mcStall || (fc.length && inMC(phaseOf(fc[fc.length - 1].x, fc[fc.length - 1].y)) && fcSeg && fcSeg.ampChange < -0.25)) {
        reasons.push({
            title: 'Maritime Continent barrier',
            text:
                'Many MJO events slow down, weaken or fail to cross the islands of Indonesia (phases 4–5): the land ' +
                'and its strong daily cycle of convection disrupt the large-scale envelope.',
            sources: [SRC.zhangLing17, SRC.zhang05],
        });
    }
    if (recent.motion === 'stalling' || recent.motion === 'slow') {
        reasons.push({
            title: 'Slow or stalled propagation',
            text:
                'A slowing MJO often reflects interaction with the background state — e.g. a persistent ' +
                'low-frequency convective pattern (ENSO, Indian Ocean Dipole) or a long-lived equatorial Rossby wave ' +
                'holding convection in place.',
            sources: [SRC.zhang05, SRC.kiladis09],
        });
    }
    if (recent.motion === 'weak' || latestAmp < 1) {
        reasons.push({
            title: 'Weak MJO',
            text:
                'Inside the unit circle the RMM index is not considered a clear MJO signal; phase and speed are ' +
                'unreliable there.',
            sources: [SRC.wh04],
        });
    }
    const enso = detectCpcEnso(cpcText);
    if (enso) {
        reasons.push({
            title: `${enso} background state`,
            text:
                `NOAA CPC's latest discussion refers to the ongoing ${enso}. A strong ENSO pattern projects onto the RMM ` +
                'index too, reinforcing the MJO where their convection lines up (constructive interference) and ' +
                'damping it where they oppose each other (destructive interference).',
            sources: [{ label: 'NOAA CPC discussion', url: data.commentary!.url }, SRC.wh04],
        });
    }
    if (fc.length) {
        reasons.push({
            title: 'Reading the forecast',
            text:
                'The ensemble mean averages members that disagree on timing, so its amplitude is damped and it ' +
                'tends to drift toward the centre at longer leads; skill also drops with lead time.',
            sources: [SRC.gottschalck10],
        });
    }
    return notes;
}
