<script>
    import { replaceState } from "$app/navigation";
    import Board from "$lib/components/Board.svelte";
    import { generateGrid, levelToString, loadLevelFromString } from "$lib/generateGrid";
    import { onMount } from "svelte";

    let cols = $state(18);
    let rows = $state(13);
    let towerAmount = $state(5);
    const edgeLoop = null;
    let towerShapeNumber = $state(2.8);
    let boardId = $state(0);
    let levelName = $state("This is definitely a level.");

    // svelte-ignore state_referenced_locally
    let grid = $state(generateGrid(rows, cols));

    // resize the grid on cols/rows change
    $effect(() => {
        const r = Math.max(1, rows);
        const c = Math.max(1, cols);

        // adjust Rows
        if (grid.length > r) grid.splice(r);
        while (grid.length < r) {
            grid.push(Array(grid[0].length).fill('empty'));
        }

        // adjust Cols
        for (let i = 0; i < grid.length; i++) {
            if (grid[i].length > c) grid[i].splice(c);
            while (grid[i].length < c) grid[i].push('empty');
        }
    });


    onMount(() => {
        const params = new URLSearchParams(window.location.search);
        const boardStr = params.get('board');
        if (boardStr) {
            const loaded = loadLevelFromString(boardStr);
            levelName = loaded.levelName;
            cols = loaded.cols;
            rows = loaded.rows;
            towerAmount = loaded.towerAmount;
            towerShapeNumber = loaded.towerShapeNumber;
            grid = loaded.grid;
            boardId++; // force placed tower reset
        }
    });


    function shareLevel() {
        const name = prompt("Name your level:", levelName);
        if (!name) return;
        levelName = name;

        const boardStr = levelToString(levelName, towerAmount, towerShapeNumber, grid);

        const url = new URL(window.location.href);
        url.searchParams.set('board', boardStr);
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        replaceState(url, {});

        navigator.clipboard.writeText(url.toString());
    }

    function newGrid() {
        grid = generateGrid(rows, cols);
        boardId++;
    }
</script>

<div class="page">
    <!-- <h1>power.connect</h1> -->
    {#key boardId}
        <Board {grid} {towerAmount} {towerShapeNumber} {edgeLoop} />
    {/key}
    <div class="bottom">
        <button onclick={newGrid}>New Grid</button>
        <button onclick={shareLevel}>Share Board</button>
        <label>Cols <input bind:value={cols}></label>
        <label>Rows <input bind:value={rows}></label>
        <label>Towers <input bind:value={towerAmount}></label>
        <label>Tower Shape <input bind:value={towerShapeNumber}></label>
    </div>
</div>

<style>
    .page {
        height: 100dvh;
        display: grid;
        grid-template-rows: 1fr auto;
    }

    .bottom {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
        border-top: 1px solid var(--paper);
    }
</style>