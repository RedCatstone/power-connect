<script lang="ts">
    import { replaceState } from "$app/navigation";
    import Board from "$lib/components/Board.svelte";
    import type { Cell } from "$lib/components/Boardcell.svelte";
    import { generateGrid, levelToString, loadLevelFromString } from "$lib/generateGrid";
    import { onMount } from "svelte";

    const MAX_SIZE = 100;

    let colsInput = $state(10);
    const cols = $derived(Math.floor(Math.min(Math.max(colsInput || 1, 1), MAX_SIZE)));
    let rowsInput = $state(10);
    const rows = $derived(Math.floor(Math.min(Math.max(rowsInput || 1, 1), MAX_SIZE)));
    let towerAmountInput = $state(5);
    const towerAmount = $derived(Math.floor(Math.min(Math.max(towerAmountInput || 5, 1), MAX_SIZE)));
    let towerShapeNumberInput = $state(2.8);
    const towerShapeNumber = $derived(Math.max(towerShapeNumberInput || 2.8, 1));

    const edgeLoop = null;
    let boardId = $state(0);
    let levelName = $state("This is definitely a level.");


    const giganticGrid = $state(generateGrid(MAX_SIZE, MAX_SIZE));
    const gridView = $derived(
        giganticGrid
            .slice(Math.floor((MAX_SIZE - rows) / 2), Math.floor((MAX_SIZE - rows) / 2) + rows)
            .map(row => row.slice(Math.floor((MAX_SIZE - cols) / 2), Math.floor((MAX_SIZE - cols) / 2) + cols))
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
            boardId++; // force placed tower reset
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

        const startY = Math.floor((MAX_SIZE - rows) / 2);
        const startX = Math.floor((MAX_SIZE - cols) / 2);

        // 3. Single-pass copy: copy newGrid cells into the center, and wipe everything else to 'empty'
        for (let y = 0; y < MAX_SIZE; y++) {
            for (let x = 0; x < MAX_SIZE; x++) {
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
        loadToGiganticGrid(generateGrid(MAX_SIZE, MAX_SIZE));
        boardId++;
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
    {#key boardId}
        <Board grid={gridView} {towerAmount} {towerShapeNumber} {edgeLoop} />
    {/key}
    <div class="bottom">
        <button onclick={newGrid}>New Grid</button>
        <button onclick={shareLevel}>Share Board</button>
        <label>Cols        <input type="number" onfocusout={updateInputs} bind:value={colsInput}></label>
        <label>Rows        <input type="number" onfocusout={updateInputs} bind:value={rowsInput}></label>
        <label>Towers      <input type="number" onfocusout={updateInputs} bind:value={towerAmountInput}></label>
        <label>Tower Shape <input type="number" onfocusout={updateInputs} bind:value={towerShapeNumberInput}></label>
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
        border-top: 1px solid var(--paper);
    }
</style>