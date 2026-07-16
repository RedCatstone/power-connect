<script lang="ts">
    import Boardcell, { type Cell } from "./Boardcell.svelte";
    /* eslint-disable svelte/require-each-key */

    const { cols, rows, towerAmount, towerRadius, towerShape }:
        { cols: number, rows: number, towerAmount: number, towerRadius: number, towerShape: number } = $props();

    let grid: Cell[][] = $state([]);
    generateGrid();

    const placedTowers: [number, number][] = $state([]);

    // the copper line going from tower1 -> tower2 -> ... -> tower5
    const linePoints = $derived(
        placedTowers.map(([y, x]) => `${x + 0.5},${y + 0.5}`).join(' ')
    );

    const towerRangeCells = $derived(getTowerRangeCells(towerRadius, towerShape));
    const towerRangeSvg = $derived(getTowerAoESvg(towerRangeCells));

    function generateGrid() {
        grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'empty'));

        // place random houses
        const threashold = (Math.random() / 2) + 0.5;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (Math.random() > threashold) grid[y][x] = 'house';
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



    function isInTowerRange(dy: number, dx: number, towerRadius: number, towerShape: number): boolean {
        const absY = Math.abs(dy);
        const absX = Math.abs(dx);

        if (towerShape > 0.5) {
            // Interpolates Diamond (0.5) to Square (1.0)
            const t = (towerShape - 0.5) * 2;
            return (absY + absX) - t * Math.min(absY, absX) <= towerRadius + 0.01;
        } else {
            // Interpolates Cross (0.0) to Diamond (0.5)
            const t = towerShape * 2;
            return (absY + absX) <= towerRadius && Math.min(absY, absX) <= t * towerRadius + 0.01;
        }
    }

    function getTowerRangeCells(towerRadius: number, towerShape: number): [number, number][] {
        const cells: [number, number][] = [];

        // Loop through the bounding box of the max possible radius
        for (let dy = -towerRadius; dy <= towerRadius; dy++) {
            for (let dx = -towerRadius; dx <= towerRadius; dx++) {
                if (isInTowerRange(dy, dx, towerRadius, towerShape)) {
                    cells.push([dy, dx]);
                }
            }
        }
        return cells;
    }

    function getTowerAoESvg(towerRangeCells: [number, number][]): string {
        const key = (x: [number, number]) => x.join(',');
        const cellSet = new Set(towerRangeCells.map(x => key(x)));
        const edges: [[number, number], [number, number]][] = [];

        for (const [dy, dx] of towerRangeCells) {
            if (!cellSet.has(`${dy - 1},${dx}`)) edges.push([[dy, dx], [dy, dx + 1]]);         // top
            if (!cellSet.has(`${dy + 1},${dx}`)) edges.push([[dy + 1, dx + 1], [dy + 1, dx]]); // bottom
            if (!cellSet.has(`${dy},${dx + 1}`)) edges.push([[dy, dx + 1], [dy + 1, dx + 1]]); // right
            if (!cellSet.has(`${dy},${dx - 1}`)) edges.push([[dy + 1, dx], [dy, dx]]);         // left
        }

        // eslint-disable-next-line svelte/prefer-svelte-reactivity
        const nextByStart = new Map<string, [[number, number], [number, number]]>();
        for (const e of edges) nextByStart.set(key(e[0]), e);

        // eslint-disable-next-line svelte/prefer-svelte-reactivity
        const visited = new Set<string>();
        let d = "";
        for (const e of edges) {
            if (visited.has(key(e[0]))) continue;
            const loopStart = e[0];
            let cur = e;
            d += `M ${loopStart[0]} ${loopStart[1]} `;
            while (true) {
                visited.add(key(cur[0]));
                d += `L ${cur[1][0]} ${cur[1][1]} `;
                if (key(cur[1]) === key(loopStart)) break;
                const next = nextByStart.get(key(cur[1]));
                if (!next) break;
                cur = next;
            }
            d += "Z ";
        }
        return d;
    }
</script>

<div class="frame">

    <!-- normal Grid Cells -->
    <div class="grid" style="--cols:{cols}; --rows:{rows}">
        {#each grid as row, y}
            {#each row as cellVal, x}
                <Boardcell val={cellVal} onclick={() => toggleTower(y, x)} />
            {/each}
        {/each}


        <!-- svg overlay layer -->
        <!-- viewBox perfectly matches the grid columns and rows so 1 unit = 1 cell -->
        <svg class="overlay" viewBox="0 0 {cols} {rows}">

            <!-- Area of Effects -->
            {#each placedTowers as [ty, tx]}
                <g transform="translate({tx}, {ty})">
                    <path d={towerRangeSvg} class="tower-range" />
                </g>
            {/each}

            <!-- Copper Line -->
            {#if placedTowers.length}
                <!-- path tower1 -> tower2 -> ... -> tower5 -->
                <polyline points={linePoints} fill="none" class="copper-line" />

                <!-- tower5 -> tower1 -->
                <line
                    y1={placedTowers[placedTowers.length - 1][0] + 0.5}
                    x1={placedTowers[placedTowers.length - 1][1] + 0.5}
                    y2={placedTowers[0][0] + 0.5}
                    x2={placedTowers[0][1] + 0.5}
                    class="copper-line next"
                />
            {/if}
        </svg>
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
        position: relative;
        --cell: min(100cqw / var(--cols), 100cqh / var(--rows));
        width: calc(var(--cell) * var(--cols));
        height: calc(var(--cell) * var(--rows));
        display: grid;
        grid-template-columns: repeat(var(--cols), 1fr);
        /* grid-template-rows: repeat(var(--rows), 1fr); */
        margin: auto;
    }

    .overlay {
        position: absolute;
        pointer-events: none;
        z-index: 10;
    }

    .tower-range {
        stroke-width: 0.1;
        stroke: var(--success);
        fill: rgb(from var(--success) r g b / 0.5);
        stroke-linejoin: round;
        stroke-linecap: round;
    }

    .copper-line {
        stroke: var(--copper-darker);
        stroke-width: 0.15;
        stroke-linejoin: round;
        stroke-linecap: round;

        &.next { stroke-dasharray: 0.3 0.4 }
    }

    .below-grid {
        display: flex;
        justify-content: space-between;
    }
</style>