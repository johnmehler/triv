<script lang="ts">
	import {
		buildDailyShareText,
		getDailyChallengeNumber,
		msUntilNextDaily
	} from '../../../shared/daily';
	import type { TriviaQuestion } from '../../../shared/types';
	import type { DailySnapshot } from '../game/daily';
	import Icon from './Icon.svelte';

	const LETTERS = ['A', 'B', 'C', 'D'];

	interface Props {
		snapshot: DailySnapshot;
		questions: TriviaQuestion[];
		onChoose: (choice: number) => void;
		onNext: () => void;
		onBack: () => void;
	}

	let { snapshot, questions, onChoose, onNext, onBack }: Props = $props();

	let remaining = $state(0);
	let untilNext = $state(msUntilNextDaily());
	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | null = null;

	const num = $derived(getDailyChallengeNumber(snapshot.dateKey));
	const score = $derived(snapshot.record.outcomes.filter((o) => o === 'correct').length);
	const total = $derived(questions.length);

	const ratio = $derived(
		snapshot.timeMs > 0 ? Math.max(0, Math.min(1, remaining / snapshot.timeMs)) : 0
	);
	const isLow = $derived(snapshot.phase === 'question' && remaining < snapshot.timeMs * 0.3);

	$effect(() => {
		if (snapshot.phase === 'question') {
			remaining = Math.max(0, snapshot.deadlineTs - Date.now());
			const iv = setInterval(() => {
				remaining = Math.max(0, snapshot.deadlineTs - Date.now());
			}, 100);
			return () => clearInterval(iv);
		}
		if (snapshot.phase === 'over') {
			untilNext = msUntilNextDaily();
			const iv = setInterval(() => {
				untilNext = msUntilNextDaily();
			}, 1000);
			return () => clearInterval(iv);
		}
	});

	function formatCountdown(ms: number): string {
		const totalSec = Math.floor(ms / 1000);
		const h = Math.floor(totalSec / 3600);
		const m = Math.floor((totalSec % 3600) / 60);
		const s = totalSec % 60;
		return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
	}

	async function copyShare() {
		try {
			await navigator.clipboard.writeText(buildDailyShareText(snapshot.record));
			copied = true;
			if (copyTimer) clearTimeout(copyTimer);
			copyTimer = setTimeout(() => (copied = false), 2000);
		} catch {
			// clipboard unavailable
		}
	}

	function onKey(e: KeyboardEvent) {
		if (snapshot.phase !== 'question' || snapshot.selected !== null) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const map: Record<string, number> = { '1': 0, a: 0, '2': 1, b: 1, '3': 2, c: 2, '4': 3, d: 3 };
		const choice = map[e.key.toLowerCase()];
		if (choice == null) return;
		e.preventDefault();
		onChoose(choice);
	}
</script>

<svelte:window onkeydown={onKey} />

<div class="daily-wrap">
	{#if snapshot.phase === 'over'}
		<section class="sheet daily-card">
			<div class="daily-head">
				<span class="daily-eyebrow">Daily Challenge #{num} · {snapshot.dateKey}</span>
				<h2 class="daily-score">{score} / {total}</h2>
				<p class="daily-caption">One official attempt per day · Next puzzle in {formatCountdown(untilNext)} UTC</p>
			</div>

			<div class="emoji-grid" aria-label="Spoiler-free result summary">
				{#each snapshot.record.outcomes as o, idx (idx)}
					<span
						class="emoji-cell"
						class:correct={o === 'correct'}
						class:wrong={o === 'wrong'}
						class:timeout={o === 'timeout'}
						title="Question {idx + 1}: {o}"
					>
						{o === 'correct' ? '🟩' : o === 'wrong' ? '🟥' : '⬛'}
					</span>
				{/each}
			</div>

			<div class="daily-actions">
				<button type="button" class="btn btn-primary btn-full" onclick={copyShare}>
					<Icon name={copied ? 'check' : 'share'} size={16} />
					<span>{copied ? 'Copied spoiler-free result' : 'Share spoiler-free result'}</span>
				</button>
				<button type="button" class="btn btn-full" onclick={onBack}>
					Back to menu
				</button>
			</div>

			<div class="recap-section">
				<h3 class="recap-heading">Today's questions</h3>
				<ul class="recap-list">
					{#each questions as q, idx (q.id)}
						{@const out = snapshot.record.outcomes[idx]}
						<li class="recap-row">
							<div class="recap-top">
								<span class="recap-cat">{idx + 1}. {q.category}</span>
								<span
									class="recap-badge"
									class:good={out === 'correct'}
									class:bad={out !== 'correct'}
								>
									{out === 'correct' ? 'Correct' : out === 'wrong' ? 'Wrong' : 'Timed out'}
								</span>
							</div>
							<p class="recap-q">{q.question}</p>
							<p class="recap-a">Answer: <strong>{q.choices[q.answer]}</strong></p>
							{#if q.fact}
								<p class="recap-fact">{q.fact}</p>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		</section>
	{:else if snapshot.question}
		{@const q = snapshot.question}
		<section class="sheet daily-card play-card">
			<div class="timer-track" aria-hidden="true">
				<div
					class="timer-fill"
					class:low={isLow}
					style="transform: scaleX({snapshot.phase === 'question' ? ratio : 0})"
				></div>
			</div>

			<div class="play-meta">
				<span>Daily #{num} · Question {snapshot.index + 1} of {total}</span>
				<span class="play-clock" class:low={isLow}>
					{#if snapshot.phase === 'reveal'}
						Revealed
					{:else}
						<Icon name="clock" size={14} />
						<span>{Math.ceil(remaining / 1000)}s</span>
					{/if}
				</span>
			</div>

			<div class="question-box">
				<span class="cat-pill">{q.category}</span>
				<h2 class="question-text">{q.question}</h2>
			</div>

			<div class="choices" role="group" aria-label="Answer choices">
				{#each q.choices as label, i (i)}
					<button
						type="button"
						class="choice"
						class:right={snapshot.phase === 'reveal' && snapshot.answer === i}
						class:wrong={snapshot.phase === 'reveal' && snapshot.selected === i && snapshot.answer !== i}
						disabled={snapshot.phase !== 'question'}
						onclick={() => onChoose(i)}
					>
						<span class="choice-letter">{LETTERS[i]}</span>
						<span class="choice-label">{label}</span>
					</button>
				{/each}
			</div>

			{#if snapshot.phase === 'reveal'}
				<div class="reveal-box">
					<p class="reveal-status" class:good={snapshot.outcome === 'correct'} class:bad={snapshot.outcome !== 'correct'}>
						{#if snapshot.outcome === 'correct'}
							Correct.
						{:else if snapshot.outcome === 'timeout'}
							Time's up — {q.choices[q.answer]}.
						{:else}
							Not quite — {q.choices[q.answer]}.
						{/if}
					</p>
					{#if q.fact}
						<p class="reveal-fact">{q.fact}</p>
					{/if}
					<button type="button" class="btn btn-primary btn-full" onclick={onNext}>
						<span>{snapshot.index + 1 >= total ? 'See daily results' : 'Next question'}</span>
						<Icon name="arrow-right" size={16} />
					</button>
				</div>
			{:else}
				<div class="play-footer">
					<span class="play-hint">A–D or 1–4 · one official attempt</span>
					<button type="button" class="btn btn-quiet" onclick={onBack}>Exit</button>
				</div>
			{/if}
		</section>
	{/if}
</div>

<style>
	.daily-wrap {
		max-width: 600px;
		margin: 12px auto 0;
	}

	.daily-card {
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.play-card {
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

	.daily-head {
		text-align: center;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--line);
	}

	.daily-eyebrow {
		font-size: 12px;
		font-weight: 500;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}

	.daily-score {
		margin: 6px 0 0;
		font-family: var(--font-display);
		font-size: 40px;
		font-weight: 500;
		letter-spacing: -0.02em;
		color: var(--ink);
	}

	.daily-caption {
		margin: 6px 0 0;
		font-size: 13px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}

	.emoji-grid {
		display: flex;
		justify-content: center;
		flex-wrap: wrap;
		gap: 8px;
		font-size: 26px;
		padding: 8px 0;
	}

	.daily-actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.recap-section {
		padding-top: 16px;
		border-top: 1px solid var(--line);
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.recap-heading {
		margin: 0;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink-2);
	}

	.recap-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.recap-row {
		padding: 12px 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.recap-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 12px;
	}

	.recap-cat {
		font-weight: 500;
		color: var(--ink-3);
	}

	.recap-badge.good {
		color: var(--good);
		font-weight: 500;
	}

	.recap-badge.bad {
		color: var(--bad);
		font-weight: 500;
	}

	.recap-q {
		margin: 0;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink);
	}

	.recap-a,
	.recap-fact {
		margin: 0;
		font-size: 13px;
		color: var(--ink-2);
	}

	.play-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 13px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	.play-clock {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-mono);
	}

	.play-clock.low {
		color: var(--bad);
	}

	.question-box {
		padding: 18px;
		border-radius: var(--radius-card);
		border: 1px solid var(--line);
		background: var(--bg);
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.cat-pill {
		align-self: flex-start;
		font-size: 12px;
		font-weight: 500;
		color: var(--accent);
		padding: 3px 9px;
		border-radius: 999px;
		background: var(--accent-tint);
	}

	.question-text {
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(20px, 3.2vw, 26px);
		font-weight: 500;
		line-height: 1.25;
		letter-spacing: -0.015em;
		color: var(--ink);
	}

	.choices {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.choice {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 48px;
		padding: 8px 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
		color: var(--ink);
		font: inherit;
		font-size: 15px;
		text-align: left;
		cursor: pointer;
	}

	.choice:hover:not(:disabled) {
		border-color: var(--ink-3);
	}

	.choice:disabled {
		cursor: default;
	}

	.choice.right {
		border-color: var(--good);
		background: color-mix(in srgb, var(--good) 14%, var(--bg));
	}

	.choice.wrong {
		border-color: var(--bad);
		background: color-mix(in srgb, var(--bad) 12%, var(--bg));
	}

	.choice-letter {
		flex: none;
		width: 22px;
		font-family: var(--font-mono);
		font-size: 13px;
		color: var(--ink-3);
	}

	.choice-label {
		line-height: 1.25;
	}

	.reveal-box {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.reveal-status {
		margin: 0;
		font-size: 15px;
		font-weight: 500;
	}

	.reveal-status.good {
		color: var(--good);
	}

	.reveal-status.bad {
		color: var(--bad);
	}

	.reveal-fact {
		margin: 0;
		font-size: 13px;
		color: var(--ink-2);
	}

	.play-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: 8px;
		border-top: 1px solid var(--line);
	}

	.play-hint {
		font-size: 12px;
		color: var(--ink-3);
	}
</style>
