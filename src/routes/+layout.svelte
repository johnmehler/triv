<script lang="ts">
	import '../app.css';
	import type { Snippet } from 'svelte';
	import { POSTER_COUNT } from '../../shared/posters';

	let { children }: { children: Snippet } = $props();
</script>

<div class="shell">
	<header class="topbar">
		<a class="brand" href="/">
			<span class="brand-mark" aria-hidden="true">
				<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
					<path
						d="M5 6h14M12 6v13"
						stroke="#f6f3ec"
						stroke-width="2.5"
						stroke-linecap="round"
					/>
				</svg>
			</span>
			<span class="brand-wordmark">triv</span>
		</a>
		<span class="topbar-meta">Daily trivia · {POSTER_COUNT} covers · Live multiplayer</span>
	</header>

	<main class="main">
		{@render children()}
	</main>
</div>
