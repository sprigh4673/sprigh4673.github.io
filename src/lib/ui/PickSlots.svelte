<script lang="ts">
	import { countries } from '#lib/game/countries';
	import { slotCount } from '#lib/game/picks';

	let { picks, onremove }: { picks: string[]; onremove: (code: string) => void } = $props();

	const names = new Map(countries.map((c) => [c.code, c.name]));
	const slots = $derived(Array.from({ length: slotCount(picks) }, (_, i) => picks[i] ?? null));
</script>

<ol class="slots" aria-label="Your picks">
	{#each slots as code, i (i)}
		<li>
			{#if code}
				<button class="slot filled" class:fourth={i === 3} onclick={() => onremove(code)}>
					<span class="n">{i + 1}</span>
					{names.get(code)}
					<span aria-hidden="true">×</span>
					<span class="sr-only">Remove</span>
				</button>
			{:else}
				<span class="slot empty" class:fourth={i === 3}>
					<span class="n">{i + 1}</span>
					{i === 3 ? 'Risk a 4th, ×3' : 'Empty'}
				</span>
			{/if}
		</li>
	{/each}
</ol>

<style>
	.slots {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.slot {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		min-height: 44px;
		padding: 0.2rem 0.7rem;
		border-radius: var(--rough);
		font: inherit;
		text-align: left;
	}

	.filled {
		border: 2px solid var(--ink);
		background: var(--paper);
		color: var(--ink);
		cursor: pointer;
	}

	.empty {
		border: 2px dashed var(--line);
		color: var(--ink-muted);
	}

	.fourth {
		border-color: var(--accent);
		color: var(--accent);
	}

	.n {
		font-family: var(--font-hand);
		font-size: 1.4rem;
	}
</style>
