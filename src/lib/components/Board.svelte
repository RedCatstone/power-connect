<script lang="ts">
    import { untrack } from "svelte";
    import Boardcell, { type Cell } from "./Boardcell.svelte";
    /* eslint-disable svelte/require-each-key */

    const { grid, towerAmount, towerShapeNumber, enableTowerEdges, }:
        { grid: Cell[][], towerAmount: number, towerShapeNumber: number, enableTowerEdges: boolean } = $props();

    type GridCoord = [number, number];

    let placedTowers: GridCoord[] = $state([]);
    let hoveredCell: GridCoord | null = $state(null);
    let bestScore: { score: number, placedTowers: GridCoord[] } = $state({ score: 0, placedTowers: [] });
    $effect(() => {
        // update bestScore if the current board has a better score
        if (score && score > bestScore.score || (score === bestScore.score && placedTowers.length < bestScore.placedTowers.length)) {
            bestScore = { score, placedTowers: [...placedTowers] };
        }
    });

    $effect(() => {
        // reset placedTowers whenever the grid changes (e.g. change grid dimensions)
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        grid;

        untrack(() => {
            placedTowers = [];
            bestScore.score = 0;
        });
    });

    $effect(() => {
        // if towerAmount setting changes, also change currently placedTowers
        if (placedTowers.length > towerAmount) {
            placedTowers.length = towerAmount;
            bestScore.score = 0;
        }
    });


    const rows = $derived(grid.length);
    const cols = $derived(grid[0]?.length ?? 0);
    const towerRadius = $derived(Math.floor(towerShapeNumber));
    const towerShape = $derived((towerShapeNumber - towerRadius) || 1);

    const energyGrid = $derived.by(() => {
        const energyGrid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));

        // 1. mark cells in tower range cells with negative values
        for (const [ty, tx] of placedTowers) {
            for (const [dy, dx] of getTowerRangeCells(ty, tx)) {
                if (energyGrid[ty + dy]?.[tx + dx] !== undefined) {
                    energyGrid[ty + dy][tx + dx]--;
                }
            }
        }

        // 2. start from the first tower, and flip the sign to positive for all reachable cells
        const reachQueue = [placedTowers[0]];
        while (reachQueue.length) {
            const current = reachQueue.pop();
            if (!current) continue;
            const [y, x] = current;

            const checkCells = [[y-1, x], [y+1, x], [y, x-1], [y, x+1]];
            for (const [cy, cx] of checkCells) {
                if (energyGrid[cy]?.[cx] < 0) {
                    energyGrid[cy][cx] *=- 1;
                    reachQueue.push([cy, cx])
                }
            }
        }

        return energyGrid;
    });

    const houseScore = 1;
    const score = $derived.by(() => {
        let score = 0;
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (grid[y][x] === 'house') {
                    if (energyGrid[y][x] === 1) score += houseScore;
                    if (energyGrid[y][x] > 1) score -= houseScore;
                }
            }
        }
        return score;
    });

    const towerEdges = $derived(getTowerEdges());


    function toggleTower(y: number, x: number) {
        const towerIdx = isTowerAt(y, x);
        if (grid[y][x] === 'empty' && placedTowers.length < towerAmount && towerIdx === null) {
            placedTowers.push([y, x]);
        }
        else if (towerIdx !== null) {
            placedTowers.splice(towerIdx, 1);
        }
    }

    function isTowerAt(y: number, x: number): number | null {
        const idx = placedTowers.findIndex(([py, px]) => py === y && px === x);
        return idx === -1 ? null : idx
    }

    function clearTowers(backTo: GridCoord[]) {
        for (const t of placedTowers.toReversed()) toggleTower(...t);
        for (const b of backTo) toggleTower(...b);
    }



    function getTowerRangeCells(ty: number, tx: number): GridCoord[] {
        const cells: GridCoord[] = [];

        const quadrants = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [signY, signX] of quadrants) {
            let maxDx = towerRadius;

            for (let absY = 0; absY <= towerRadius; absY++) {
                const dy = absY * signY;

                for (let absX = 0; absX <= maxDx; absX++) {
                    const dx = absX * signX;

                    // if it hits a rock, it blocks this row and all subsequent rows in this quadrant
                    if (grid[ty + dy]?.[tx + dx] === 'rock') {
                        maxDx = absX - 1;
                        break;
                    }

                    const duplicateOnAxis = (dy === 0 || dx === 0) && signX * signY === 1;
                    if (isInTowerRange(dy, dx) && !duplicateOnAxis) {
                        cells.push([dy, dx]);
                    }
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
    }


    function getTowerEdges(): { y1: number, x1: number, y2: number, x2: number }[] {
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
    <div class="grid" style="--cols:{cols}; --rows:{rows}">
        <!-- Grid Cells -->
        {#each grid as row, y}
            {#each row as cellType, x}
                <Boardcell
                    {cellType}
                    tower={isTowerAt(y, x) !== null}
                    energy={energyGrid[y][x]}
                    onclick={() => toggleTower(y, x)}
                    onmouseenter={() => hoveredCell = [y, x]}
                    onmouseleave={() => hoveredCell = null}
                />
            {/each}
        {/each}

        <svg class="overlay" viewBox="0 0 {cols} {rows}"> <!-- 1 unit = 1 cell -->
            <!-- Area of Effects -->
            {#if hoveredCell && grid[hoveredCell[0]][hoveredCell[1]] === 'empty'}
                <g transform="translate({hoveredCell[1]}, {hoveredCell[0]})">
                    <path d={getTowerRangeSvg(...hoveredCell)} class="tower-range" />
                </g>
            {/if}

            <!-- Copper Line -->
            {#if enableTowerEdges}
                {#each towerEdges as edge}
                    {@const tower1Power = energyGrid[edge.y1][edge.x1]}
                    {@const tower2Power = energyGrid[edge.y2][edge.x2]}
                    <!-- {#if tower1Power > 0 || tower2Power > 0} -->
                        <g transform="translate(0.5, 0.5)">
                            <line class="copper-line" x1={edge.x1} x2={edge.x2} y1={edge.y1} y2={edge.y2}
                                class:unreachable={tower1Power !== tower2Power}
                            />
                        </g>
                    <!-- {/if} -->
                {/each}
            {/if}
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
</div>


<style>
    .frame {
        container-type: size;
        margin: 5%;
    }

    .grid {
        position: relative;
        /* 99cqh to leave a tiny bit more space on the bottom for the Best: text */
        --cell: min(100cqw / var(--cols), 99cqh / var(--rows));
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
        stroke: var(--energy);
        stroke-width: 0.1;
        fill: none;  /* rgb(from var(--energy) r g b / 0) */
        stroke-linejoin: round;
        stroke-linecap: round;
    }

    .copper-line {
        stroke: var(--energy-darker);
        stroke-width: 0.15;
        stroke-linejoin: round;
        stroke-linecap: round;

        &.unreachable {
            /* stroke: var(--bad); */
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