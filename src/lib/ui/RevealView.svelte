<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import type { PuzzleQuestion, Reveal } from '#lib/api/types';
	import { category } from '#lib/game/categories';
	import { countries } from '#lib/game/countries';
	import { bonusLine, formatScore, pickPoints, signed } from '#lib/game/score';
	import { formatDate } from '#lib/game/time';
	import WorldMap from './WorldMap.svelte';

	let {
		question,
		reveal,
		nextLabel,
		onnext
	}: { question: PuzzleQuestion; reveal: Reveal; nextLabel: string; onnext: () => void } = $props();

	let heading: HTMLHeadingElement;
	// A new screen moves focus here, so a screen reader reads the new reveal.
	onMount(() => heading.focus());

	const names = new Map(countries.map((c) => [c.code, c.name]));
	const nameOf = (code: string) => names.get(code) ?? code;

	const points = $derived(pickPoints(reveal));
	const bonus = $derived(bonusLine(reveal.multiplier));
	const picked = $derived(reveal.picks.map((p) => p.code));
	const answers = $derived(
		[...reveal.answers].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'en'))
	);
	const source = $derived(/^https:\/\//.test(reveal.source) ? new URL(reveal.source) : null);

	/** The question score counts up (spec section 9.4, item 3). */
	const shown = new Tween(prefersReducedMotion.current ? untrack(() => reveal.score) : 0, { duration: prefersReducedMotion.current ? 0 : 700 });
	$effect(() => {
		shown.target = reveal.score;
	});
</script>

<article class="screen">
	<header>
		<span class="chip">{category(question.category).label}</span>
		<span class="muted">Question {question.question} of 3</span>
	</header>
	<h1 tabindex="-1" bind:this={heading}>{question.prompt}</h1>
	<WorldMap {picked} answers={reveal.answers} />

	<ul class="picks">
		{#each reveal.picks as pick, i (pick.code)}
			<li class={pick.correct ? 'ok' : 'bad'}>
				<span aria-hidden="true">{pick.correct ? '✓' : '✗'}</span>
				<span class="sr-only">{pick.correct ? 'Correct:' : 'Wrong:'}</span>
				{nameOf(pick.code)}
				<span class="points">{signed(points[i])}</span>
			</li>
		{/each}
	</ul>
	{#if bonus}<p class="bonus">{bonus}</p>{/if}
	<p class="score hand">
		<span aria-hidden="true">{formatScore(Math.round(shown.current))}</span>
		<span class="sr-only">{formatScore(reveal.score)}</span>
		<span class="muted">points</span></p>

	<section>
		<h2>All {answers.length} answers</h2>
		<p>
			{#each answers as code, i (code)}<span class:found={picked.includes(code)}>{nameOf(code)}</span
				>{i < answers.length - 1 ? ', ' : ''}{/each}
		</p>
		{#if reveal.note}<p>{reveal.note}</p>{/if}
		<p class="muted">
			{#if source}<a href={source.href} target="_blank" rel="noopener noreferrer"
					>Source: {source.hostname}</a
				>{/if}
			{#if reveal.asOf}· As of {formatDate(reveal.asOf)}{/if}
		</p>
	</section>

	<button class="button primary" onclick={onnext}>{nextLabel}</button>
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

	.picks {
		display: grid;
		gap: 0.2rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 1.25rem;
	}

	.picks li {
		display: flex;
		gap: 0.5rem;
	}

	.points {
		margin-left: auto;
		font-variant-numeric: tabular-nums;
	}

	.bonus,
	.score {
		margin: 0;
	}

	.score {
		font-size: 2.6rem;
	}

	.found {
		color: var(--ok);
		font-weight: bold;
	}
</style>
