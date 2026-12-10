<script lang="ts">
	import type { Snippet } from 'svelte';

	interface StandingRow {
		name: string;
		score: number;
		correct: number;
		you?: boolean;
	}

	interface Props {
		standings: StandingRow[];
		title?: string;
		actions?: Snippet;
	}

	let { standings, title = 'Final scores', actions }: Props = $props();
</script>

<div class="triv-card">
	<h2 class="triv-center" style="margin-top: 0">{title}</h2>
	{#each standings as s, i (s.name)}
		<div class="result-row" class:you={s.you} class:first={i === 0}>
			<span>
				<span class="result-rank">{i + 1}</span>
				<span class="player-name">{s.name}</span>
				{#if s.you}<span class="triv-muted"> (you)</span>{/if}
			</span>
			<span class="result-score">{s.score} pts · {s.correct} correct</span>
		</div>
	{/each}
	{#if actions}
		<div style="margin-top: 16px">{@render actions()}</div>
	{/if}
</div>
