<script lang="ts">
    export type Cell = { typ: 'empty' | 'house' | 'tower', energy: number, reachable: boolean };

    const { val, onclick, onmouseenter, onmouseleave }:
        { val: Cell, onclick: () => void, onmouseenter: () => void, onmouseleave: () => void } = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="cell"
    class:empty={val.typ === 'empty'}
    class:tower={val.typ === 'tower'}
    class:house={val.typ === 'house'}
    class:one-energy={val.energy}
    class:more-energy={val.energy > 1}
    class:unreachable={val.energy && !val.reachable}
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

        &.one-energy { background: rgb(from var(--success) r g b / 0.2) }
        &.unreachable { background: rgb(from var(--danger) r g b / 0.2) }
        /* &.more-energy { background: rgb(from var(--danger) r g b / 0.2) } */
    }

    .house {
        &::after {
            content: '';
            position: absolute;
            inset: 10px;
            border: 2px solid gray;
        }
        &.one-energy::after { background: var(--success) }
        &.more-energy::after { background: var(--danger) }
    }

    .tower::after {
        content: '';
        position: absolute;
        inset: 4px;
        background: var(--energy);
    }

    .empty, .tower { cursor: pointer }
</style>