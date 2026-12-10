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

<div class="results-wrap">
	<section class="sheet results-card">
		<div class="results-head">
			<h2 class="results-title">{title}</h2>
		</div>

		<ol class="results-list">
			{#each standings as s, i (s.name)}
				<li class="result-row" class:you={s.you} class:first={i === 0}>
					<span class="result-left">
						<span class="result-rank">{i + 1}</span>
						<span class="result-name">{s.name}</span>
						{#if s.you}
							<span class="you-tag">You</span>
						{/if}
					</span>
					<span class="result-score">{s.score} pts · {s.correct} correct</span>
				</li>
			{/each}
		</ol>

		{#if actions}
			<div class="results-actions">{@render actions()}</div>
		{/if}
	</section>
</div>

<style>
	.results-wrap {
		max-width: 560px;
		margin: 12px auto 0;
	}

	.results-card {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.results-head {
		padding-bottom: 14px;
		border-bottom: 1px solid var(--line);
	}

	.results-title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.15;
		color: var(--ink);
	}

	.results-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.result-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 46px;
		padding: 0 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
	}

	.result-row.you {
		border-color: var(--line-strong);
	}

	.result-row.first {
		border-color: var(--good-line);
		background: var(--good-tint);
	}

	.result-left {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
	}

	.result-rank {
		width: 20px;
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--ink-3);
	}

	.result-row.first .result-rank {
		color: var(--good);
	}

	.result-name {
		font-weight: 500;
		color: var(--ink);
	}

	.you-tag {
		font-size: 12px;
		color: var(--ink-2);
		padding: 2px 8px;
		border-radius: 4px;
		background: var(--surface-raised);
	}

	.result-score {
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.results-actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-top: 4px;
	}
</style>
