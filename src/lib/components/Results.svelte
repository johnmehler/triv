<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { CompetitionFormat } from '../../../shared/types';

	interface StandingRow {
		name: string;
		score: number;
		correct: number;
		you?: boolean;
		lives?: number;
		eliminated?: boolean;
		eliminatedRound?: number | null;
		isTeam?: boolean;
		memberNames?: string[];
	}

	interface Props {
		standings: StandingRow[];
		title?: string;
		format?: CompetitionFormat;
		actions?: Snippet;
	}

	let { standings, title = 'Final scores', format = 'speed', actions }: Props = $props();
</script>

<div class="results-wrap">
	<section class="sheet results-card">
		<div class="results-head">
			<h2 class="results-title">{title}</h2>
		</div>

		<ol class="results-list">
			{#each standings as s, i (s.name + i)}
				<li class="result-row" class:you={s.you} class:first={i === 0}>
					<div class="result-left">
						<span class="result-rank">{i + 1}</span>
						<div class="result-identity">
							<span class="result-name-line">
								<span class="result-name">{s.name}</span>
								{#if s.you}
									<span class="you-tag">{s.isTeam ? 'Your team' : 'You'}</span>
								{/if}
								{#if format === 'elimination' && i === 0 && !s.eliminated}
									<span class="winner-tag">Last standing</span>
								{/if}
							</span>
							{#if s.memberNames && s.memberNames.length > 0}
								<span class="result-members">{s.memberNames.join(', ')}</span>
							{/if}
						</div>
					</div>
					<span class="result-score">
						{#if format === 'elimination'}
							{#if s.eliminated}
								Out round {s.eliminatedRound ?? '?'} · {s.correct} right
							{:else}
								{'♥'.repeat(Math.max(0, s.lives ?? 0))} · {s.correct} right
							{/if}
						{:else if format === 'traditional'}
							{s.score} / 55 pts · {s.correct}/10 right
						{:else}
							{s.score} pts · {s.correct} correct
						{/if}
					</span>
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
		max-width: 580px;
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
		min-height: 50px;
		padding: 8px 14px;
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
		flex-shrink: 0;
	}

	.result-row.first .result-rank {
		color: var(--good);
	}

	.result-identity {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.result-name-line {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}

	.result-name {
		font-weight: 500;
		color: var(--ink);
	}

	.result-members {
		font-size: 12px;
		color: var(--ink-3);
	}

	.you-tag {
		font-size: 11px;
		color: var(--ink-2);
		padding: 2px 7px;
		border-radius: 4px;
		background: var(--surface-raised);
	}

	.winner-tag {
		font-size: 11px;
		color: var(--good);
		font-weight: 500;
		padding: 2px 7px;
		border-radius: 4px;
		background: var(--surface);
		border: 1px solid var(--good-line);
	}

	.result-score {
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
		flex-shrink: 0;
	}

	.results-actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-top: 4px;
	}
</style>
