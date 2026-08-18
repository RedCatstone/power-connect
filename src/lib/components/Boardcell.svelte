<script lang="ts">
    export type Cell = 'empty' | 'house' | 'rock';

    const { cellType, tower, energy, onclick, onmouseenter, onmouseleave }:
        { cellType: Cell, tower: boolean, energy: number, onclick: () => void, onmouseenter: () => void, onmouseleave: () => void } = $props();
</script>

<button class="cell invis"
    class:house={cellType === 'house'}
    class:tower={tower}
    class:rock={cellType === 'rock'}
    class:any-energy={energy > 0}
    class:more-energy={energy > 1}
    class:unreachable={energy < 0}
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

        &.any-energy { background: rgb(from var(--success) r g b / 0.3) }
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
        &.any-energy::after { background: var(--success) }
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