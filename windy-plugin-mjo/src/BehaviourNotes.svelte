<section class="notes">
    <h3 class="notes__title">MJO behaviour</h3>

    {#if notes.recent.length}
        <h4>Past week</h4>
        <ul>
            {#each notes.recent as line}<li>{line}</li>{/each}
        </ul>
    {/if}

    {#if notes.history.length}
        <h4>Recent history</h4>
        <ul>
            {#each notes.history as line}<li>{line}</li>{/each}
        </ul>
    {/if}

    {#if notes.forecast.length}
        <h4>Forecast</h4>
        <ul>
            {#each notes.forecast as line}<li>{line}</li>{/each}
        </ul>
    {/if}

    {#if notes.reasons.length}
        <h4>Why it may be behaving this way</h4>
        {#each notes.reasons as r}
            <div class="reason">
                <b>{r.title}.</b>
                {r.text}
                <span class="src">
                    {#each r.sources as s, i}
                        {i ? '; ' : ''}<a href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer">{s.label}</a>
                    {/each}
                </span>
            </div>
        {/each}
    {/if}

    {#if commentary && commentary.paragraphs.length}
        <h4>Expert discussion · NOAA CPC</h4>
        <div class="cpc">
            <div class="cpc__meta">
                Global Tropics Hazards Outlook{#if commentary.issued}, issued {formatDate(commentary.issued)}{/if}{#if commentary.valid}{' '}·
                    valid {formatDate(commentary.valid[0])}–{formatDate(commentary.valid[1])}{/if}
                {#if stale}<span class="cpc__stale">· may be outdated</span>{/if}
            </div>
            <blockquote>{commentary.paragraphs[0]}</blockquote>
            {#if commentary.paragraphs.length > 1}
                {#if expanded}
                    {#each commentary.paragraphs.slice(1) as p}<blockquote>{p}</blockquote>{/each}
                {/if}
                <span class="more" on:click={() => (expanded = !expanded)}>
                    {expanded ? 'Show less' : 'Model forecast discussion…'}
                </span>
            {/if}
            <div class="src">
                Source: <a href={safeUrl(commentary.url)} target="_blank" rel="noopener noreferrer">{commentary.source}</a>
                (U.S. government work, public domain)
            </div>
        </div>
    {/if}

    <p class="disclaimer">
        Speeds are measured as the rotation of the RMM phase angle (a typical MJO takes 30–60 days per
        cycle); the notes are generated automatically from the data above.
    </p>
</section>

<script lang="ts">
    import { analyseBehaviour } from './behaviour';
    import { formatDate } from './mjo';
    import { safeUrl } from './safeText';

    import type { Forecast, MjoData, MjoState } from './mjo';

    export let data: MjoData;
    export let timeline: MjoState[];
    /** The other ensemble, for a model comparison line */
    export let other: Forecast | null = null;

    let expanded = false;

    $: notes = analyseBehaviour(data, timeline, other);
    $: commentary = data.commentary || null;
    // CPC issues the discussion weekly; flag it when it is more than two weeks old
    $: stale = !!commentary?.issued && Date.now() - Date.parse(commentary.issued) > 15 * 864e5;
</script>

<style lang="less">
    .notes {
        margin-top: 14px;
        padding-top: 10px;
        border-top: 1px solid rgba(255, 255, 255, 0.15);
        font-size: 12px;
        line-height: 1.55;
        h4 {
            margin: 10px 0 4px;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            opacity: 0.6;
        }
        ul {
            margin: 0;
            padding-left: 16px;
        }
        li {
            margin-bottom: 3px;
        }
        a {
            color: #7cc7ff;
            text-decoration: underline dotted;
        }
    }
    .notes__title {
        margin: 0;
        font-size: 15px;
    }
    .reason {
        margin-bottom: 6px;
    }
    .src {
        display: block;
        font-size: 10px;
        opacity: 0.75;
    }
    .cpc {
        padding: 6px 8px;
        border-left: 3px solid #7cc7ff;
        background: rgba(124, 199, 255, 0.07);
        blockquote {
            margin: 4px 0;
        }
    }
    .cpc__meta {
        font-size: 10px;
        opacity: 0.7;
    }
    .cpc__stale {
        color: #ffb74d;
    }
    .more {
        display: inline-block;
        margin: 2px 0 4px;
        color: #7cc7ff;
        cursor: pointer;
    }
    .disclaimer {
        margin: 10px 0 0;
        font-size: 10px;
        opacity: 0.55;
    }
</style>
