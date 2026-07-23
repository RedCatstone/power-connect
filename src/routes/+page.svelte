<script>
    import Board from "$lib/components/Board.svelte";

    const cols = 18;
    const rows = 13;
    const towerAmount = 5;
    const towerRadius = 2;
    const edgeLoop = false;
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
        <input bind:value={towerShape}>
    </div>
</div>

<style>
    .page {
        height: 100dvh;
        display: grid;
        grid-template-rows: 1fr auto;
    }
</style>