<script lang="ts">
	import { onMount } from 'svelte';
	import type { PuzzleQuestion } from '#lib/api/types';
	import { category } from '#lib/game/categories';
	import { addPick, canLockIn, removePick, togglePick } from '#lib/game/picks';
	import { scoreHint } from '#lib/game/score';
	import CountrySearch from './CountrySearch.svelte';
	import PickSlots from './PickSlots.svelte';
	import WorldMap from './WorldMap.svelte';

	let {
		question,
		picks,
		busy,
		message,
		canRetry,
		onchange,
		onlockin,
		onretry
	}: {
		question: PuzzleQuestion;
		picks: string[];
		busy: boolean;
		message: string | null;
		canRetry: boolean;
		onchange: (picks: string[]) => void;
		onlockin: () => void;
		onretry: () => void;
	} = $props();

	let heading: HTMLHeadingElement;
	// A new screen moves focus here, so a screen reader reads the new question.
	onMount(() => heading.focus());
</script>

<article class="screen">
	<header>
		<span class="chip">{category(question.category).label}</span>
		<span class="muted">Question {question.question} of 3</span>
	</header>
	<h1 tabindex="-1" bind:this={heading}>{question.prompt}</h1>
	<WorldMap picked={picks} onpick={(code) => onchange(togglePick(picks, code))} />
	<CountrySearch {picks} onpick={(code) => onchange(addPick(picks, code))} />
	<PickSlots {picks} onremove={(code) => onchange(removePick(picks, code))} />
	<p class="muted hint">{scoreHint(picks.length)}</p>
	{#if message}
		<div class="message" role="alert">
			<p>{message}</p>
			{#if canRetry}
				<button class="button" onclick={onretry} disabled={busy}>Retry</button>
			{/if}
		</div>
	{/if}
	<button class="button primary" onclick={onlockin} disabled={busy || !canLockIn(picks)}>
		{busy ? 'Locking in…' : 'Lock in'}
	</button>
</article>

<style>
	.screen {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.hint {
		margin: 0;
	}

	.message p {
		margin: 0 0 0.4rem;
	}
</style>
