<script lang="ts">
	import '../app.css';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="triv-app">
	<header class="triv-header">
		<span class="triv-logo">TRIV</span>
		<span class="triv-tagline">daily trivia, no flash required</span>
	</header>
	{@render children()}
</div>
