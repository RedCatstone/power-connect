<script lang="ts">
    import { SvelteMap, SvelteSet } from "svelte/reactivity";
    import Boardcell, { type Cell } from "./Boardcell.svelte";
    /* eslint-disable svelte/require-each-key */

    const { cols, rows, towerAmount, towerRadius, towerShape, edgeLoop, }:
        { cols: number, rows: number, towerAmount: number, towerRadius: number, towerShape: number, edgeLoop: boolean } = $props();

    type GridCoord = [number, number];

    let grid = $state(generateGrid());
    let hoveredCell: GridCoord | null = $state(null);
    const placedTowers: GridCoord[] = $state([]);

    const score = $derived(calculateScore());
    const towerEdges = $derived(getTowerEdges());
    const towerRangeCells = $derived(getTowerRangeCells());
    const towerRangeSvg = $derived(getTowerRangeSvg());


    function generateGrid(): Cell[][] {
        let grid: Cell[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ typ: 'empty', energy: 0, reachable: false })));

        // place random houses
        const threashold = (Math.random() / 2) + 0.6;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (Math.random() > threashold) grid[y][x].typ = 'house';
            }
        }
        return grid
    }

    function toggleTower(y: number, x: number) {
        let diff;
        if (grid[y][x].typ === 'empty') {
            if (placedTowers.length >= towerAmount) return;
            grid[y][x].typ = 'tower';
            placedTowers.push([y, x]);
            diff = 1;
        }
        else if (grid[y][x].typ === 'tower') {
            grid[y][x].typ = 'empty';
            const removeIdx = placedTowers.findIndex(([py, px]) => py === y && px === x);
            placedTowers.splice(removeIdx, 1);
            diff = -1;
        }
        else return;

        for (const [dy, dx] of towerRangeCells) {
            if (grid[y + dy]?.[x + dx]) {
                grid[y + dy][x + dx].energy += diff;
            }
        }
        updateGridReachability();
    }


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

    function getTowerEdges(): {y1: number, x1: number, y2: number, x2: number}[] {
        if (edgeLoop) return placedTowers.map(([y1, x1], i) => {
            const [y2, x2] = placedTowers[(i + 1) % placedTowers.length];
            return { y1, y2, x1, x2 }
        });

        const connected = new SvelteSet([0]);
        const edges = [];

        // Prim's MST (minimum spanning tree) algorithm
        // loop until all towers are connected to the network
        while (connected.size < placedTowers.length) {
            let minDistance = Infinity;
            let bestEdge = null;
            let nextNode = -1;

            for (const u of connected) {
                for (let v = 0; v < placedTowers.length; v++) {
                    if (!connected.has(v)) {
                        const edge = {
                            y1: placedTowers[u][0], x1: placedTowers[u][1],
                            y2: placedTowers[v][0], x2: placedTowers[v][1]
                        };
                        const dist = Math.sqrt((edge.y1 - edge.y2)**2 + (edge.x1 - edge.x2)**2);
                        if (dist < minDistance) {
                            minDistance = dist;
                            bestEdge = edge;
                            nextNode = v;
                        }
                    }
                }
            }
            if (bestEdge) {
                edges.push(bestEdge);
                connected.add(nextNode);
            }
        }
        return edges;
    }

    function calculateScore(): number {
        const houseScore = 3;

        let unreachable = false;
        let score = 0;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                let cell = grid[y][x];
                if (cell.typ === 'tower' && !cell.reachable) unreachable = true;
                if (cell.typ === 'house') {
                    if (cell.energy === 1) score += houseScore;
                    if (cell.energy > 1) score -= houseScore;
                }
            }
        }
        return unreachable ? 0 : score;
    }

    function updateGridReachability() {
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                grid[y][x].reachable = false;
            }
        }

        const colorQueue = [placedTowers[0]];
        while (colorQueue.length) {
            const current = colorQueue.pop();
            if (!current) continue;
            const [y, x] = current;

            checkCell(y - 1, x);
            checkCell(y + 1, x);
            checkCell(y, x - 1);
            checkCell(y, x + 1);

            function checkCell(cy: number, cx: number) {
                if (grid[cy]?.[cx]?.energy && !grid[cy][cx].reachable) {
                    grid[cy][cx].reachable = true;
                    colorQueue.push([cy, cx])
                }
            }
        }
    }



    function getTowerRangeSvg(): string {
        const key = (x: [number, number]) => x.join(',');
        const cellSet = new Set(towerRangeCells.map(x => key(x)));
        const edges: [[number, number], [number, number]][] = [];

        for (const [dy, dx] of towerRangeCells) {
            if (!cellSet.has(`${dy - 1},${dx}`)) edges.push([[dy, dx], [dy, dx + 1]]);         // top
            if (!cellSet.has(`${dy + 1},${dx}`)) edges.push([[dy + 1, dx + 1], [dy + 1, dx]]); // bottom
            if (!cellSet.has(`${dy},${dx + 1}`)) edges.push([[dy, dx + 1], [dy + 1, dx + 1]]); // right
            if (!cellSet.has(`${dy},${dx - 1}`)) edges.push([[dy + 1, dx], [dy, dx]]);         // left
        }

        const nextByStart = new SvelteMap<string, [[number, number], [number, number]]>();
        for (const e of edges) nextByStart.set(key(e[0]), e);

        const visited = new SvelteSet<string>();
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
            {#each towerEdges as edge}
                <g transform="translate(0.5, 0.5)">
                    <line class="copper-line" x1={edge.x1} x2={edge.x2} y1={edge.y1} y2={edge.y2} />
                </g>
            {/each}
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
        /* &.next { stroke-dasharray: 0.3 0.4 } */
    }

    .below-grid {
        display: flex;
        justify-content: space-between;
    }
</style>