<script>
    import Board from "$lib/components/Board.svelte";
</script>

<div class="page">
    <h1>power.connect</h1>
    <Board />
    <button>Does something (probably)</button>
</div>

<style>
    .page {
        height: 100dvh;
        display: grid;
        grid-template-rows: auto 1fr auto;
    }
</style>