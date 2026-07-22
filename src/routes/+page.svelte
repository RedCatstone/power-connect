<script>
    import Board from "$lib/components/Board.svelte";

    const cols = 14;
    const rows = 10;
    const towerAmount = 5;
    const towerRadius = 2;
    const towerShape = 0.5;
    let boardId = $state(0);
</script>

<div class="page">
    <h1>power.connect</h1>
    {#key boardId}
        <Board {cols} {rows} {towerAmount} {towerRadius} {towerShape}/>
    {/key}
    <div>
        <button onclick={() => boardId += 1}>New Grid</button>
    </div>
</div>

<style>
    .page {
        height: 100dvh;
        display: grid;
        grid-template-rows: auto 1fr auto;
    }
</style>