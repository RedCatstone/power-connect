<script lang="ts">
    import Boardcell, { type Cell } from "./Boardcell.svelte";
    /* eslint-disable svelte/require-each-key */

    const { cols, rows, towerAmount, towerRadius, towerShape }:
        { cols: number, rows: number, towerAmount: number, towerRadius: number, towerShape: number } = $props();

    type GridCoord = [number, number];

    let grid = $state(generateGrid());
    const score = $derived(calculateScore());

    let hoveredCell: GridCoord | null = $state(null);
    const placedTowers: GridCoord[] = $state([]);

    const towerRangeCells = $derived(getTowerRangeCells());
    const towerRangeSvg = $derived(getTowerAoESvg());


    function generateGrid(): Cell[][] {
        let grid: Cell[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ typ: 'empty' })));

        // place random houses
        const threashold = (Math.random() / 2) + 0.5;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (Math.random() > threashold) grid[y][x] = { typ: 'house', towers: 0, destroyed: false };
            }
        }
        return grid
    }

    function toggleTower(y: number, x: number) {
        let diff;
        if (grid[y][x].typ === 'empty') {
            if (placedTowers.length >= towerAmount) return;
            grid[y][x] = { typ: 'tower' };
            placedTowers.push([y, x]);
            diff = 1;
        }
        else if (grid[y][x].typ === 'tower') {
            grid[y][x] = { typ: 'empty' };
            const removeIdx = placedTowers.findIndex(([py, px]) => py === y && px === x);
            placedTowers.splice(removeIdx, 1);
            diff = -1;
        }
        else return;

        for (const [dy, dx] of towerRangeCells) {
            const hy = y + dy;
            const hx = x + dx;
            if (grid[hy]?.[hx]?.typ === 'house') {
                grid[hy][hx].towers += diff;
            }
        }
    }


    function isInTowerRange(dy: number, dx: number): boolean {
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

    function getTowerRangeCells(): GridCoord[] {
        const cells: GridCoord[] = [];

        // Loop through the bounding box of the max possible radius
        for (let dy = -towerRadius; dy <= towerRadius; dy++) {
            for (let dx = -towerRadius; dx <= towerRadius; dx++) {
                if (isInTowerRange(dy, dx)) {
                    cells.push([dy, dx]);
                }
            }
        }
        return cells;
    }

    function calculateScore(): number {
        const houseScore = 5;

        let score = 0;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                let cell = grid[y][x];
                if (cell.typ === 'house') {
                    if (cell.towers === 1) score += houseScore;
                    if (cell.towers > 1) score -= houseScore;
                }
            }
        }
        return score;
    }

    function getTowerAoESvg(): string {
        const key = (x: GridCoord) => x.join(',');
        const cellSet = new Set(towerRangeCells.map(x => key(x)));
        const edges: [GridCoord, GridCoord][] = [];

        for (const [dy, dx] of towerRangeCells) {
            if (!cellSet.has(`${dy - 1},${dx}`)) edges.push([[dy, dx], [dy, dx + 1]]);         // top
            if (!cellSet.has(`${dy + 1},${dx}`)) edges.push([[dy + 1, dx + 1], [dy + 1, dx]]); // bottom
            if (!cellSet.has(`${dy},${dx + 1}`)) edges.push([[dy, dx + 1], [dy + 1, dx + 1]]); // right
            if (!cellSet.has(`${dy},${dx - 1}`)) edges.push([[dy + 1, dx], [dy, dx]]);         // left
        }

        // eslint-disable-next-line svelte/prefer-svelte-reactivity
        const nextByStart = new Map<string, [GridCoord, GridCoord]>();
        for (const e of edges) nextByStart.set(key(e[0]), e);

        // eslint-disable-next-line svelte/prefer-svelte-reactivity
        const visited = new Set<string>();
        let d = "";

        // --- THE MAGIC INSET FUNCTION ---
        // This calculates a corner pushed slightly into the inside of the shape
        const getInsetPoint = (pt: GridCoord) => {
            const [y, x] = pt;

            // Check the 4 cells surrounding this specific vertex
            const TL = cellSet.has(`${y - 1},${x - 1}`);
            const TR = cellSet.has(`${y - 1},${x}`);
            const BL = cellSet.has(`${y},${x - 1}`);
            const BR = cellSet.has(`${y},${x}`);

            let vecY = 0, vecX = 0;
            // Pull the vertex towards the cells that are INSIDE the AoE
            if (TL) { vecY -= 1; vecX -= 1; }
            if (TR) { vecY -= 1; vecX += 1; }
            if (BL) { vecY += 1; vecX -= 1; }
            if (BR) { vecY += 1; vecX += 1; }

            // Normalize so straight lines stay perfectly straight
            vecY = Math.sign(vecY);
            vecX = Math.sign(vecX);

            const towerInset = 0.02;
            return `${x + vecX * towerInset} ${y + vecY * towerInset}`;
        };

        for (const e of edges) {
            if (visited.has(key(e[0]))) continue;
            const loopStart = e[0];
            let cur = e;

            // Apply the inset to every point we draw
            d += `M ${getInsetPoint(loopStart)} `;
            while (true) {
                visited.add(key(cur[0]));
                d += `L ${getInsetPoint(cur[1])} `;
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
                <Boardcell
                    val={cellVal}
                    onclick={() => toggleTower(y, x)}
                    onmouseenter={() => hoveredCell = [y, x]}
                    onmouseleave={() => hoveredCell = null}
                />
            {/each}
        {/each}

        <svg class="overlay" viewBox="0 0 {cols} {rows}"> <!-- 1 unit = 1 cell -->
            <!-- Area of Effects -->
            {#each placedTowers as [ty, tx]}
                {#if hoveredCell?.[0] === ty && hoveredCell?.[1] === tx}
                    <g transform="translate({tx}, {ty})">
                        <path d={towerRangeSvg} class="tower-range" />
                    </g>
                {/if}
            {/each}

            <!-- Copper Line -->
            {#if placedTowers.length}
                <polygon fill="none" class="copper-line"
                    points={placedTowers.map(([y, x]) => `${x + 0.5},${y + 0.5}`).join(' ')}
                />
            {/if}
        </svg>
    </div>
    <div class="below-grid">
        <span>{placedTowers.length}/{towerAmount} Towers</span>
        <span>{score} Score</span>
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
        stroke: var(--success);
        stroke-width: 0.04;
        fill: rgb(from var(--success) r g b / 0.2);
        stroke-linejoin: round;
        stroke-linecap: round;
    }

    .copper-line {
        stroke: var(--energy-darker);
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