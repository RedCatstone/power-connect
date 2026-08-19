<script lang="ts">
    import { replaceState } from "$app/navigation";
    import Board from "$lib/components/Board.svelte";
    import type { Cell } from "$lib/components/Boardcell.svelte";
    import { clamp, generateGrid, GRID_SIZE, levelToString, loadLevelFromString } from "$lib/generateGrid";
    import { onMount } from "svelte";


    let colsInput = $state(15);
    const cols = $derived(Math.floor(clamp(colsInput, GRID_SIZE.min, GRID_SIZE.max, 15)));
    let rowsInput = $state(15);
    const rows = $derived(Math.floor(clamp(rowsInput, GRID_SIZE.min, GRID_SIZE.max, 15)));
    let towerAmountInput = $state(5);
    const towerAmount = $derived(Math.floor(clamp(towerAmountInput, 1, GRID_SIZE.max, 5)));
    let towerShapeNumberInput = $state(2.8);
    const towerShapeNumber = $derived(clamp(towerShapeNumberInput, 1, GRID_SIZE.max, 2.8));
    let enableTowerEdges = $state(false);

    let levelName = $state("Randomly Generated Level");


    const giganticGrid = $state(generateGrid(GRID_SIZE.max, GRID_SIZE.max));
    const gridView = $derived(
        giganticGrid
            .slice(Math.floor((GRID_SIZE.max - rows) / 2), Math.floor((GRID_SIZE.max - rows) / 2) + rows)
            .map(row => row.slice(Math.floor((GRID_SIZE.max - cols) / 2), Math.floor((GRID_SIZE.max - cols) / 2) + cols))
    );


    onMount(() => {
        const params = new URLSearchParams(window.location.search);
        const boardStr = params.get('board');
        if (boardStr) {
            const loaded = loadLevelFromString(boardStr);
            levelName = loaded.levelName;
            towerAmountInput = loaded.towerAmount;
            towerShapeNumberInput = loaded.towerShapeNumber;
            loadToGiganticGrid(loaded.grid);
        }
    });


    function shareLevel() {
        const name = prompt("Name your level:", levelName);
        if (!name) return;
        levelName = name;

        const boardStr = levelToString(levelName, towerAmount, towerShapeNumber, gridView);

        const url = new URL(window.location.href);
        url.searchParams.set('board', boardStr);
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        replaceState(url, {});

        navigator.clipboard.writeText(url.toString());
    }

    function loadToGiganticGrid(newGrid: Cell[][]) {
        rowsInput = newGrid.length;
        colsInput = newGrid[0]?.length ?? 0;

        const startY = Math.floor((GRID_SIZE.max - rows) / 2);
        const startX = Math.floor((GRID_SIZE.max - cols) / 2);

        // 3. Single-pass copy: copy newGrid cells into the center, and wipe everything else to 'empty'
        for (let y = 0; y < GRID_SIZE.max; y++) {
            for (let x = 0; x < GRID_SIZE.max; x++) {
                const relY = y - startY;
                const relX = x - startX;

                if (relY >= 0 && relY < rows && relX >= 0 && relX < cols) {
                    giganticGrid[y][x] = newGrid[relY][relX];
                } else {
                    giganticGrid[y][x] = 'empty';
                }
            }
        }
    }

    function newGrid() {
        loadToGiganticGrid(generateGrid(rows, cols));
    }

    function updateInputs() {
        colsInput = cols;
        rowsInput = rows;
        towerAmountInput = towerAmount;
        towerShapeNumberInput = towerShapeNumber;
    }
</script>

<div class="page">
    <span>{levelName}</span>
    <Board grid={gridView} {towerAmount} {towerShapeNumber} {enableTowerEdges} />
    <div class="bottom">
        <button onclick={newGrid}>New Grid</button>
        <button onclick={shareLevel}>Share Board</button>
        <label>Cols        <input type="number" onfocusout={updateInputs} bind:value={colsInput}></label>
        <label>Rows        <input type="number" onfocusout={updateInputs} bind:value={rowsInput}></label>
        <label>Towers      <input type="number" onfocusout={updateInputs} bind:value={towerAmountInput}></label>
        <label>Tower Shape <input type="number" onfocusout={updateInputs} bind:value={towerShapeNumberInput}></label>
        <!-- <label><input type="checkbox" onfocusout={updateInputs} bind:checked={enableTowerEdges}> Tower Edges</label> -->
    </div>
</div>

<style>
    .page {
        height: 100dvh;
        display: grid;
        grid-template-rows: auto 1fr auto;
    }

    span {
        text-align: center;
        margin-top: 1%;
    }

    .bottom {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        border-top: 1px solid var(--paper-text);
    }
</style>