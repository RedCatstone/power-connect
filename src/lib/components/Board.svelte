<script lang="ts">
    import Boardcell, { type Cell } from "./Boardcell.svelte";
    /* eslint-disable svelte/require-each-key */

    const { cols, rows, towerAmount, towerShapeNumber, edgeLoop, }:
        { cols: number, rows: number, towerAmount: number, towerShapeNumber: number, edgeLoop: boolean } = $props();

    type GridCoord = [number, number];

    const grid = $state(generateGrid());
    const placedTowers: GridCoord[] = $state([]);
    let hoveredCell: GridCoord | null = $state(null);
    let bestScore: { score: number, placedTowers: GridCoord[] } = $state({ score: 0, placedTowers: [] });
    $effect(() => {
        if (score && score > bestScore.score || (score === bestScore.score && placedTowers.length < bestScore.placedTowers.length)) {
            bestScore = { score, placedTowers: [...placedTowers] };
        }
    });

    const towerRadius = $derived(Math.floor(towerShapeNumber));
    const towerShape = $derived((towerShapeNumber - towerRadius) || 1);
    $effect(() => console.log(towerRadius, towerShape));
    const energyGrid = $derived(getEnergyGrid());
    const reachableGrid = $derived(getReachableGrid());
    const score = $derived(calcScore());
    const towerEdges = $derived(getTowerEdges());


    function generateGrid(): Cell[][] {
        const grid: Cell[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'empty'));

        const scatterElement = (element: Cell, frac: number) => {
            const threashold = (Math.random() / frac);
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (Math.random() < threashold) grid[y][x] = element;
                }
            }
        }

        scatterElement('house', 2.5);
        scatterElement('rock', 5);

        return grid
    }

    function toggleTower(y: number, x: number) {
        if (grid[y][x] === 'empty' && placedTowers.length < towerAmount) {
            grid[y][x] = 'tower';
            placedTowers.push([y, x]);
        }
        else if (grid[y][x] === 'tower') {
            grid[y][x] = 'empty';
            const removeIdx = placedTowers.findIndex(([py, px]) => py === y && px === x);
            placedTowers.splice(removeIdx, 1);
        }
    }

    function clearTowers(backTo: GridCoord[]) {
        for (const t of placedTowers.toReversed()) toggleTower(...t);
        for (const b of backTo) toggleTower(...b);
    }


    function getTowerRangeCells(ty: number, tx: number): GridCoord[] {
        const cells: GridCoord[] = [];

        // Loop through the bounding box of the max possible radius
        for (let dy = -towerRadius; dy <= towerRadius; dy++) {
            for (let dx = -towerRadius; dx <= towerRadius; dx++) {
                if (isInTowerRange(dy, dx) && !areaHasAnyRocks(ty, tx, ty+dy, tx+dx)) {
                    cells.push([dy, dx]);
                }
            }
        }
        return cells;

        function isInTowerRange(dy: number, dx: number): boolean {
            // equation is |y/s|^(p / (1 - p))  +  |x/s|^(p / (1 - p))  <=  1
            // where s is scale and p is shape [0, 1]
            dy = Math.abs(dy);
            dx = Math.abs(dx);
            const exponent = towerShape / (1 - towerShape);

            if (exponent === Infinity && dy <= towerRadius && dx <= towerRadius) return true

            return (dy / towerRadius)**exponent
                 + (dx / towerRadius)**exponent <= 1.1
        }

        function areaHasAnyRocks(y1: number, x1: number, y2: number, x2: number): boolean {
            const [minY, maxY] = [Math.min(y1, y2), Math.max(y1, y2)];
            const [minX, maxX] = [Math.min(x1, x2), Math.max(x1, x2)];

            for (let y = minY; y <= maxY; y++) {
                for (let x = minX; x <= maxX; x++) {
                    if (grid[y]?.[x] === 'rock') return true;
                }
            }
            return false;
        }
    }

    function getEnergyGrid(): number[][] {
        const energyGrid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));

        for (const [ty, tx] of placedTowers) {
            for (const [dy, dx] of getTowerRangeCells(ty, tx)) {
                if (grid[ty + dy]?.[tx + dx]) {
                    energyGrid[ty + dy][tx + dx]++;
                }
            }
        }
        return energyGrid;
    }

    function getReachableGrid(): number[][] {
        const reachableGrid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => -1));

        for (let i = 0; i < placedTowers.length; i++) {
            const colorQueue = [placedTowers[i]];
            while (colorQueue.length) {
                const current = colorQueue.pop();
                if (!current) continue;
                const [y, x] = current;

                checkCell(y - 1, x);
                checkCell(y + 1, x);
                checkCell(y, x - 1);
                checkCell(y, x + 1);

                function checkCell(cy: number, cx: number) {
                    if (energyGrid[cy]?.[cx] && reachableGrid[cy][cx] === -1) {
                        reachableGrid[cy][cx] = i;
                        colorQueue.push([cy, cx])
                    }
                }
            }
        }
        return reachableGrid;
    }


    function calcScore(): number | null {
        const houseScore = 1;

        let unreachable = false;
        let score = 0;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (grid[y][x] === 'tower' && reachableGrid[y][x]) unreachable = true;
                if (grid[y][x] === 'house') {
                    if (energyGrid[y][x] === 1) score += houseScore;
                    if (energyGrid[y][x] > 1) score -= houseScore;
                }
            }
        }
        return unreachable ? null : score;
    }


    function getTowerEdges(): { y1: number, x1: number, y2: number, x2: number }[] {
        if (edgeLoop) return placedTowers.map(([y1, x1], i) => {
            const [y2, x2] = placedTowers[(i + 1) % placedTowers.length];
            return { y1, y2, x1, x2 }
        });

        // eslint-disable-next-line svelte/prefer-svelte-reactivity
        const connected = new Set([0]);
        const edges = [];

        // Prim's MST (minimum spanning tree) algorithm
        // loop until all towers are connected to the network
        while (connected.size < placedTowers.length) {
            let minDistance = Infinity;
            let bestEdge = null;
            let nextNode = -1;

            for (const u of connected) {
                for (let v = 0; v < placedTowers.length; v++) {
                    const edge = {
                        y1: placedTowers[u][0], x1: placedTowers[u][1],
                        y2: placedTowers[v][0], x2: placedTowers[v][1]
                    };
                    if (!connected.has(v)) {
                        if (isLineClear(edge.y1, edge.x1, edge.y2, edge.x2)) {
                            const dist = Math.sqrt((edge.y1 - edge.y2)**2 + (edge.x1 - edge.x2)**2);
                            if (dist < minDistance) {
                                minDistance = dist;
                                bestEdge = edge;
                                nextNode = v;
                            }
                        }
                        else if (nextNode === -1) nextNode = v;
                    }
                }
            }
            if (bestEdge) edges.push(bestEdge);
            connected.add(nextNode);
        }
        return edges;

        function isLineClear(y1: number, x1: number, y2: number, x2: number): boolean {
            y1 += 0.5; x1 += 0.5; y2 += 0.5; x2 += 0.5;

            for (let ry = 0; ry < rows; ry++) {
                for (let rx = 0; rx < cols; rx++) {
                    if (grid[ry][rx] !== 'rock') continue;

                    // 1. Broad phase: Check if line bounding box overlaps the rock
                    if (Math.min(x1, x2) > rx + 1 || Math.max(x1, x2) < rx) continue;
                    if (Math.min(y1, y2) > ry + 1 || Math.max(y1, y2) < ry) continue;

                    // 2. Narrow phase
                    const lineEq = (x: number, y: number) => (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
                    const v1 = lineEq(rx, ry);
                    const v2 = lineEq(rx+1, ry);
                    const v3 = lineEq(rx, ry+1);
                    const v4 = lineEq(rx+1, ry+1);

                    const max = Math.max(v1, v2, v3, v4);
                    const min = Math.min(v1, v2, v3, v4);

                    // RULE 1: Strict interior crossing.
                    // If it goes inside the square boundaries, it blocks instantly.
                    if (max > 1e-6 && min < -1e-6) return false;

                    // RULE 2: The "Diagonal Squeeze".
                    // If it passes EXACTLY through a corner, one of the values will be ~0.
                    // We allow it to nudge, UNLESS the rock directly opposite that corner is also a rock.
                    if (Math.abs(v1) < 1e-6 && grid[ry - 1]?.[rx - 1] === 'rock') return false; // top-left
                    if (Math.abs(v2) < 1e-6 && grid[ry - 1]?.[rx + 1] === 'rock') return false; // top-right
                    if (Math.abs(v3) < 1e-6 && grid[ry + 1]?.[rx - 1] === 'rock') return false; // bottom-left
                    if (Math.abs(v4) < 1e-6 && grid[ry + 1]?.[rx + 1] === 'rock') return false; // bottom-right
                }
            }
            return true;
        }
    }

    function getTowerRangeSvg(ty: number, tx: number): string {
        const key = (x: [number, number]) => x.join(',');
        const towerRangeCells = getTowerRangeCells(ty, tx);
        const cellSet = new Set(towerRangeCells.map(x => key(x)));
        const edges: [[number, number], [number, number]][] = [];

        for (const [dy, dx] of towerRangeCells) {
            if (!cellSet.has(`${dy - 1},${dx}`)) edges.push([[dx, dy], [dx + 1, dy]]);         // top
            if (!cellSet.has(`${dy + 1},${dx}`)) edges.push([[dx + 1, dy + 1], [dx, dy + 1]]); // bottom
            if (!cellSet.has(`${dy},${dx + 1}`)) edges.push([[dx + 1, dy], [dx + 1, dy + 1]]); // right
            if (!cellSet.has(`${dy},${dx - 1}`)) edges.push([[dx, dy + 1], [dx, dy]]);         // left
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
            {#each row as cellType, x}
                <Boardcell
                    {cellType}
                    energy={energyGrid[y][x]}
                    unreachable={reachableGrid[y][x] !== 0}
                    onclick={() => toggleTower(y, x)}
                    onmouseenter={() => hoveredCell = [y, x]}
                    onmouseleave={() => hoveredCell = null}
                />
            {/each}
        {/each}

        <svg class="overlay" viewBox="0 0 {cols} {rows}"> <!-- 1 unit = 1 cell -->
            <!-- Area of Effects -->
            {#if hoveredCell && ['tower', 'empty'].includes(grid[hoveredCell[0]][hoveredCell[1]])}
                <g transform="translate({hoveredCell[1]}, {hoveredCell[0]})">
                    <path d={getTowerRangeSvg(...hoveredCell)} class="tower-range" />
                </g>
            {/if}

            <!-- Copper Line -->
            <!-- {#each towerEdges as edge}
                <g transform="translate(0.5, 0.5)">
                    <line class="copper-line" x1={edge.x1} x2={edge.x2} y1={edge.y1} y2={edge.y2}
                        class:unreachable={reachableGrid[edge.y1][edge.x1] != reachableGrid[edge.y2][edge.x2]}
                     />
                </g>
            {/each} -->
        </svg>
    </div>
    <div class="below-grid">
        <div class="span-box">
            <span>{placedTowers.length}/{towerAmount} Towers</span>
            {#if placedTowers.length}
                <button class="invis" onclick={() => clearTowers([])}>Clear</button>
            {/if}
        </div>
        <div class="span-box">
            <span>Score: {score ?? '-'}</span>
            {#if score !== bestScore.score}
                <button class="invis" onclick={() => clearTowers(bestScore.placedTowers)}>Best: {bestScore.score ?? '-'}</button>
            {/if}
        </div>
    </div>
    <div class="below-grid">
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
        stroke-width: 0.1;
        fill: none;  /* rgb(from var(--success) r g b / 0) */
        stroke-linejoin: round;
        stroke-linecap: round;
    }

    .copper-line {
        stroke: var(--energy-darker);
        stroke-width: 0.15;
        stroke-linejoin: round;
        stroke-linecap: round;

        &.unreachable {
            /* stroke: var(--danger); */
            stroke-dasharray: 0.3 0.4;
        }
    }

    .below-grid {
        display: flex;
        justify-content: space-between;
    }

    .span-box {
        display: flex;
        flex-direction: column;
    }
</style>