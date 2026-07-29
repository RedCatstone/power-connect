<script lang="ts">
    export type Cell = 'empty' | 'house' | 'tower' | 'rock';

    const { cellType, energy, unreachable, onclick, onmouseenter, onmouseleave }:
        { cellType: Cell, energy: number, unreachable: boolean, onclick: () => void, onmouseenter: () => void, onmouseleave: () => void } = $props();
</script>

<button class="cell invis"
    class:house={cellType === 'house'}
    class:tower={cellType === 'tower'}
    class:rock={cellType === 'rock'}
    class:one-energy={energy}
    class:more-energy={energy > 1}
    class:unreachable={energy && unreachable}
    {onclick}
    {onmouseenter}
    {onmouseleave}
    aria-label="{cellType} cell, energy: {energy}">
</button>

<style>
    .cell {
        position: relative;
        outline: 1px solid var(--paper);
        margin: 0.5px; /* so the outline is 1px thick everywhere */
        cursor: pointer;

        &.one-energy { background: rgb(from var(--success) r g b / 0.3) }
        &.unreachable { background: rgb(from var(--danger) r g b / 0.3) }

        &:focus-visible {
            outline: 3px solid var(--energy);
            outline-offset: -3px;
        }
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

    .rock {
        cursor: unset;
        &::after {
            content: '';
            position: absolute;
            inset: 0;
            background: darkgoldenrod;
        }
    }
</style>