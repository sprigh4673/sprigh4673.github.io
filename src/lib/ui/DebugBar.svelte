<script lang="ts">
	import { newPlayer } from '#lib/api/client';

	let busy = $state(false);
	let failed = $state(false);

	async function reset() {
		busy = true;
		failed = false;
		try {
			await newPlayer();
			location.reload();
		} catch {
			failed = true;
			busy = false;
		}
	}
</script>

<div class="bar">
	<span class="chip">Debug</span>
	<button class="button" type="button" disabled={busy} onclick={reset}>New player</button>
	{#if failed}
		<p class="message" role="alert">No new player. Check the connection.</p>
	{/if}
</div>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
	}

	.message {
		flex-basis: 100%;
		text-align: center;
	}
</style>
