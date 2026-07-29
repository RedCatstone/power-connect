<script>
    import Board from "$lib/components/Board.svelte";

    let cols = $state(18);
    let rows = $state(13);
    let towerAmount = $state(5);
    const edgeLoop = false;
    let towerShapeNumber = $state(2.8);
    let boardId = $state(0);
</script>

<div class="page">
    <!-- <h1>power.connect</h1> -->
    {#key boardId}
        <Board {cols} {rows} {towerAmount} {towerShapeNumber} {edgeLoop} />
    {/key}
    <div class="bottom">
        <button onclick={() => boardId += 1}>New Grid</button>
        <button onclick={() => boardId += 1}>Share Board</button>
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