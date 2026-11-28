<script lang="ts">
	import '@fontsource/caveat/700.css';
	import '@fontsource/patrick-hand/400.css';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { DEBUG_KEY, readDebug } from '#lib/game/debug';
	import DebugBar from '#lib/ui/DebugBar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let debug = $state(false);

	// Debug mode stays on for the browser tab. If storage fails, only the address counts.
	onMount(() => {
		try {
			debug = readDebug(location.search, sessionStorage.getItem(DEBUG_KEY) === 'on');
			sessionStorage.setItem(DEBUG_KEY, debug ? 'on' : 'off');
		} catch {
			debug = readDebug(location.search, false);
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="page">
	<header><a class="logo hand" href={resolve('/')}>Wunderlost</a></header>
	<main>{@render children()}</main>
	<footer class="muted">
		<a href={resolve('/how-to-play')}>How to play</a> · <a href={resolve('/privacy')}>Privacy</a>
	</footer>
	{#if debug}<DebugBar />{/if}
</div>

<style>
	.page {
		display: grid;
		grid-template-rows: auto 1fr auto;
		gap: 1rem;
		min-height: 100dvh;
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.75rem 1rem 1.5rem;
	}

	.logo {
		display: inline-block;
		padding: 0.3rem 0;
		color: var(--ink);
		font-size: 2rem;
		text-decoration: none;
	}

	main {
		display: grid;
		align-content: start;
		gap: 1rem;
		min-width: 0;
	}

	footer {
		font-size: 1rem;
		text-align: center;
	}

	/* Tap targets of at least 44 px (spec section 9.3, item 4). */
	footer a {
		display: inline-block;
		padding: 0.7rem 0.4rem;
	}
</style>
