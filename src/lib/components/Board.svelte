<script lang="ts">
    import Boardcell, { type Cell } from "./Boardcell.svelte";
    /* eslint-disable svelte/require-each-key */

    const { cols, rows, towerAmount }: { cols: number, rows: number, towerAmount: number } = $props();

    let grid: Cell[][] = $state([]);
    generateGrid();

    const placedTowers: [number, number][] = $state([]);

    function generateGrid() {
        grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'empty'));
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (Math.random() > 0.8) grid[y][x] = 'house';
            }
        }
    }

    function toggleTower(y: number, x: number) {
        if (grid[y][x] === 'empty' && placedTowers.length < towerAmount) {
            grid[y][x] = 'tower';
            placedTowers.push([y, x]);
        }
        else if (grid[y][x] === 'tower') {
            grid[y][x] = 'empty';
            const removeIdx = placedTowers.findIndex(([placedY, placedX]) => placedY === y && placedX === x);
            placedTowers.splice(removeIdx, 1);
        }
    }
</script>

<div class="frame">
    <div class="grid" style="--cols:{cols}; --rows:{rows}">
        {#each grid as row, y}
            {#each row as cell, x}
                <Boardcell val={cell} onclick={() => toggleTower(y, x)} />
            {/each}
        {/each}
    </div>
    <div class="below-grid">
        <span>{placedTowers.length}/{towerAmount} Towers</span>
        <span>50 Score</span>
    </div>
</div>


<style>
    .frame {
        container-type: size;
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

    .below-grid {
        display: flex;
        justify-content: space-between;
    }
</style>