{#each lines as l}
    <div class:small={l.small}>{#each l.parts as p}{#if typeof p === 'string'}{p}{:else}<span class={p.style}>{p.text}</span>{/if}{/each}</div>
{/each}

<script lang="ts">
    import type { TipLine } from './safeText';

    /** Rendered as text, never as HTML */
    export let lines: TipLine[];
</script>

<style lang="less">
    .small {
        font-size: smaller;
        opacity: 0.7;
    }
    .b {
        font-weight: bold;
    }
    .pos {
        color: #ff8a70;
    }
    .neg {
        color: #7fbfff;
    }
</style>
