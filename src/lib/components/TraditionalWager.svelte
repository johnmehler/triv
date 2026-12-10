<script lang="ts">
	import type { PlayerStructure } from '../../../shared/types';
	import Icon from './Icon.svelte';

	interface ScoreItem {
		name: string;
		score: number;
		you?: boolean;
	}

	interface Props {
		index: number;
		total: number;
		categoryLabel: string;
		deadlineTs: number;
		timeMs: number;
		usedWagers: number[];
		pendingWager: number | null;
		lockedWager: boolean;
		wagerProgress: { count: number; total: number } | null;
		structure: PlayerStructure;
		isCaptain: boolean;
		captainName: string | null;
		/** Map of wager value (1-10) -> array of teammate names suggesting it */
		suggestedByValue?: Record<number, string[]>;
		scoreboard?: ScoreItem[];
		onSelectWager: (value: number, lock: boolean) => void;
		onSuggestWager?: (value: number) => void;
	}

	let {
		index,
		total,
		categoryLabel,
		deadlineTs,
		timeMs,
		usedWagers,
		pendingWager,
		lockedWager,
		wagerProgress = null,
		structure,
		isCaptain,
		captainName,
		suggestedByValue = {},
		scoreboard = [],
		onSelectWager,
		onSuggestWager
	}: Props = $props();

	let remaining = $state(0);

	const ratio = $derived(timeMs > 0 ? Math.max(0, Math.min(1, remaining / timeMs)) : 0);
	const isLow = $derived(!lockedWager && remaining < timeMs * 0.3);
	const usedSet = $derived(new Set(usedWagers));
	const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
	const canControl = $derived(structure === 'ffa' || isCaptain);

	const lowestRemaining = $derived.by(() => {
		for (const v of values) {
			if (!usedSet.has(v)) return v;
		}
		return 1;
	});

	$effect(() => {
		if (lockedWager) {
			remaining = 0;
			return;
		}
		remaining = Math.max(0, deadlineTs - Date.now());
		const iv = setInterval(() => {
			remaining = Math.max(0, deadlineTs - Date.now());
		}, 100);
		return () => clearInterval(iv);
	});

	function handleTap(val: number) {
		if (lockedWager || usedSet.has(val)) return;
		if (canControl) {
			onSelectWager(val, false);
		} else {
			onSuggestWager?.(val);
		}
	}

	function lockNow() {
		if (!canControl || lockedWager) return;
		const val = pendingWager && !usedSet.has(pendingWager) ? pendingWager : lowestRemaining;
		onSelectWager(val, true);
	}
</script>

<div class="wager-wrap">
	<section class="sheet wager-card">
		<div class="timer-track" aria-hidden="true">
			<div
				class="timer-fill"
				class:low={isLow}
				style="transform: scaleX({lockedWager ? 0 : ratio})"
			></div>
		</div>

		<div class="wager-meta">
			<span class="wager-round">Round {index + 1} of {total} · Confidence Wager</span>
			<div class="wager-status" class:low={isLow}>
				{#if lockedWager}
					<span>Wager locked: {pendingWager ?? lowestRemaining} pts</span>
				{:else if wagerProgress}
					<span>{wagerProgress.count} of {wagerProgress.total} locked · {Math.ceil(remaining / 1000)}s</span>
				{:else}
					<Icon name="clock" size={14} />
					<span>{Math.ceil(remaining / 1000)}s</span>
				{/if}
			</div>
		</div>

		<div class="category-reveal">
			<span class="category-eyebrow">Upcoming category</span>
			<h2 class="category-name">{categoryLabel}</h2>
			<p class="category-sub">
				Pick a value 1–10 before the question appears. Correct earns that value; wrong or blank earns 0.
			</p>
		</div>

		{#if structure === 'teams'}
			<div class="captain-bar" class:you={isCaptain}>
				<Icon name="crown" size={14} />
				<span>
					{#if isCaptain}
						You're Captain this round — pick &amp; lock your team's wager
					{:else}
						Captain: {captainName ?? 'Team'} — tap a number to suggest
					{/if}
				</span>
			</div>
		{/if}

		<div class="wager-grid" role="group" aria-label="Confidence values 1 to 10">
			{#each values as v (v)}
				{@const used = usedSet.has(v)}
				{@const picked = pendingWager === v}
				{@const suggs = suggestedByValue[v] ?? []}
				<button
					type="button"
					class="wager-chip"
					class:used
					class:picked
					disabled={used || lockedWager}
					onclick={() => handleTap(v)}
				>
					<span class="wager-num">{v}</span>
					{#if suggs.length > 0}
						<span class="wager-suggs">{suggs.join(', ')}</span>
					{/if}
				</button>
			{/each}
		</div>

		{#if canControl && !lockedWager}
			<button
				type="button"
				class="btn btn-primary btn-full"
				onclick={lockNow}
			>
				<Icon name="check" size={16} />
				<span>
					{pendingWager && !usedSet.has(pendingWager)
						? `Lock ${pendingWager} pts`
						: `Lock lowest remaining (${lowestRemaining} pts)`}
				</span>
			</button>
		{:else if lockedWager}
			<p class="wager-note">Locked at {pendingWager ?? lowestRemaining} pts. Waiting on the room…</p>
		{:else}
			<p class="wager-note">If no value is chosen before time runs out, {lowestRemaining} (lowest remaining) is assigned.</p>
		{/if}

		{#if scoreboard.length > 0}
			<div class="mini-board">
				{#each scoreboard as s (s.name)}
					<span class="mini-pill" class:you={s.you}>
						<span>{s.name}</span>
						<strong>{s.score}</strong>
					</span>
				{/each}
			</div>
		{/if}
	</section>
</div>

<style>
	.wager-wrap {
		max-width: 580px;
		margin: 8px auto 0;
	}

	.wager-card {
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding-top: 28px;
	}

	.timer-track {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 4px;
		background: var(--surface-raised);
	}

	.timer-fill {
		width: 100%;
		height: 100%;
		background: var(--accent);
		transform-origin: left center;
		transition: transform 100ms linear, background-color 200ms var(--ease);
	}

	.timer-fill.low {
		background: var(--bad);
	}

	.wager-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: 13px;
		color: var(--ink-2);
	}

	.wager-round {
		font-variant-numeric: tabular-nums;
	}

	.wager-status {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-mono);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}

	.wager-status.low {
		color: var(--bad);
	}

	.category-reveal {
		padding: 20px;
		border-radius: var(--radius-card);
		border: 1px solid var(--line);
		background: var(--bg);
		text-align: center;
	}

	.category-eyebrow {
		display: block;
		font-size: 12px;
		font-weight: 500;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--accent);
	}

	.category-name {
		margin: 6px 0 0;
		font-family: var(--font-display);
		font-size: clamp(26px, 4vw, 34px);
		font-weight: 500;
		letter-spacing: -0.02em;
		color: var(--ink);
	}

	.category-sub {
		margin: 8px auto 0;
		max-width: 46ch;
		font-size: 13px;
		color: var(--ink-3);
	}

	.captain-bar {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 8px 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
		font-size: 13px;
		color: var(--ink-2);
	}

	.captain-bar.you {
		border-color: var(--accent);
		background: var(--accent-tint);
		color: var(--ink);
		font-weight: 500;
	}

	.wager-grid {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 8px;
	}

	.wager-chip {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 54px;
		padding: 6px 4px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line-strong);
		background: var(--bg);
		color: var(--ink);
		transition: border-color 140ms var(--ease), background-color 140ms var(--ease);
	}

	.wager-chip:hover:not(:disabled) {
		border-color: var(--ink);
	}

	.wager-chip.picked {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 14%, var(--bg));
	}

	.wager-chip.used {
		opacity: 0.35;
		text-decoration: line-through;
		cursor: not-allowed;
		background: var(--surface-raised);
	}

	.wager-num {
		font-family: var(--font-mono);
		font-size: 18px;
		font-weight: 600;
	}

	.wager-suggs {
		font-size: 10px;
		color: var(--accent);
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.wager-note {
		margin: 0;
		text-align: center;
		font-size: 13px;
		color: var(--ink-3);
	}

	.mini-board {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding-top: 10px;
		border-top: 1px solid var(--line);
	}

	.mini-pill {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid var(--line);
		background: var(--bg);
		font-size: 12px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	.mini-pill.you {
		border-color: var(--line-strong);
		color: var(--ink);
	}
</style>
