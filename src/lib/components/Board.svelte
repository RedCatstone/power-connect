<script lang="ts">
    const cols = 10;
    const rows = 7;
</script>

<div class="frame">
    <div class="grid" style="--cols:{cols}; --rows:{rows}">
        {#each { length: rows }, y}
            {#each { length: cols }, x}
                <div class="cell">{y} {x}</div>
            {/each}
        {/each}
    </div>
</div>


<style>
    .frame {
        container-type: size;
        min-height: 0;
        min-width: 0;
        display: flex;
        margin: 5%;
    }

    .grid {
        --cell: min(100cqw / var(--cols), 100cqh / var(--rows));
        width: calc(var(--cell) * var(--cols));
        height: calc(var(--cell) * var(--rows));
        display: grid;
        grid-template-columns: repeat(var(--cols), 1fr);
        /* grid-template-rows: repeat(var(--rows), 1fr); */
        margin: auto;
    }

    .cell {
        outline: 1px solid var(--paper);
        margin: 0.5px; /* so the outline is 1px thick everywhere */
    }
</style>