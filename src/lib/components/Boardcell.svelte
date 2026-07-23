<script lang="ts">
    export type Cell = 'empty' | 'house' | 'tower';

    const { cellType, energy, reachable, onclick, onmouseenter, onmouseleave }:
        { cellType: Cell, energy: number, reachable: boolean, onclick: () => void, onmouseenter: () => void, onmouseleave: () => void } = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="cell"
    class:house={cellType === 'house'}
    class:tower={cellType === 'tower'}
    class:one-energy={energy}
    class:more-energy={energy > 1}
    class:unreachable={energy && !reachable}
    {onclick}
    {onmouseenter}
    {onmouseleave}
    role="button"
    tabindex="0">
</div>

<style>
    .cell {
        position: relative;
        outline: 1px solid var(--paper);
        margin: 0.5px; /* so the outline is 1px thick everywhere */
        cursor: pointer;

        &.one-energy { background: rgb(from var(--success) r g b / 0.3) }
        &.unreachable { background: rgb(from var(--danger) r g b / 0.3) }
    }

    .house {
        cursor: unset;

        &::after {
            content: '';
            position: absolute;
            inset: 15%;
            border: 2px solid gray;
        }
        &.one-energy::after { background: var(--success) }
        &.more-energy::after { background: var(--danger) }
    }

    .tower::after {
        content: '';
        position: absolute;
        inset: 7%;
        background: var(--energy);
    }
</style>