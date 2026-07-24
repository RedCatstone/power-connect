<script>
    import Board from "$lib/components/Board.svelte";

    let cols = $state(18);
    let rows = $state(13);
    let towerAmount = $state(5);
    const edgeLoop = false;
    let towerRadius = $state(2);
    let towerShape = $state(0.8);
    let boardId = $state(0);
</script>

<div class="page">
    <!-- <h1>power.connect</h1> -->
    {#key boardId}
        <Board {cols} {rows} {towerAmount} {towerRadius} {towerShape} {edgeLoop} />
    {/key}
    <div>
        <button onclick={() => boardId += 1}>New Grid</button>
        <input bind:value={cols}>
        <input bind:value={rows}>
        <input bind:value={towerAmount}>
        <input bind:value={towerShape}>
        <input bind:value={towerRadius}>
    </div>
</div>

<style>
    .page {
        height: 100dvh;
        display: grid;
        grid-template-rows: 1fr auto;
    }
</style>