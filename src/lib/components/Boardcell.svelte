<script lang="ts">
    export type Cell = 'empty' | 'house' | 'tower';

    const { val, onclick }: { val: Cell, onclick: () => void } = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="cell"
    class:empty={val === 'empty'}
    class:house={val === 'house'}
    class:tower={val === 'tower'}
    {onclick}
    role="button"
    tabindex="0">
</div>

<style>
    .cell {
        outline: 1px solid var(--paper);
        margin: 0.5px; /* so the outline is 1px thick everywhere */
    }
    .house {
        background: var(--ink-soft);
    }
    .tower {
        background: var(--copper);
    }

    .empty, .tower { cursor: pointer }
</style>