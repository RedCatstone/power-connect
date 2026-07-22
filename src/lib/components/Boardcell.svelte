<script lang="ts">
    export type Cell = { typ: 'empty' } | { typ: 'house', towers: number, destroyed: boolean } | { typ: 'tower' };

    const { val, onclick, onmouseenter, onmouseleave }:
        { val: Cell, onclick: () => void, onmouseenter: () => void, onmouseleave: () => void } = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="cell"
    class:empty={val.typ === 'empty'}
    class:tower={val.typ === 'tower'}
    class:house={val.typ === 'house'}
        class:one={val.typ === 'house' && val.towers === 1}
        class:more={val.typ === 'house' && val.towers > 1}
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
    }

    .house {
        &::after {
            content: '';
            position: absolute;
            inset: 10px;
            border: 2px solid gray;
        }
        &.one::after { background: var(--success) }
        &.more::after { background: var(--danger) }
    }

    .tower {
        background: var(--energy);
    }

    .empty, .tower { cursor: pointer }
</style>