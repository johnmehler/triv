<script lang="ts">
	import Icon from './Icon.svelte';

	interface OtherResult {
		name: string;
		choice: number | null;
		correct: boolean;
		points: number;
	}

	interface RevealInfo {
		correctIndex: number;
		fact: string | null;
		myChoice: number; // -1 = no answer / timeout
		myCorrect: boolean;
		myPoints: number;
		others?: OtherResult[];
	}

	interface Props {
		category: string;
		question: string;
		choices: string[];
		phase: 'answering' | 'reveal';
		/** Local-clock timestamp when time runs out. */
		deadlineTs: number;
		timeMs: number;
		selected: number | null;
		reveal: RevealInfo | null;
		index: number;
		total: number;
		answeredCount?: { count: number; total: number } | null;
		onAnswer: (choice: number) => void;
		onQuit?: () => void;
	}

	let {
		category,
		question,
		choices,
		phase,
		deadlineTs,
		timeMs,
		selected,
		reveal,
		index,
		total,
		answeredCount = null,
		onAnswer,
		onQuit
	}: Props = $props();

	let remaining = $state(0);
	const KEYMAP: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, A: 0, B: 1, C: 2, D: 3 };

	$effect(() => {
		if (phase !== 'answering') return;
		remaining = Math.max(0, deadlineTs - Date.now());
		const iv = setInterval(() => {
			remaining = Math.max(0, deadlineTs - Date.now());
		}, 100);
		return () => clearInterval(iv);
	});

	function onKeydown(e: KeyboardEvent) {
		if (phase !== 'answering' || selected !== null) return;
		const idx = KEYMAP[e.key.toUpperCase()];
		if (idx !== undefined && idx < choices.length) onAnswer(idx);
	}

	const ratio = $derived(timeMs > 0 ? Math.max(0, Math.min(1, remaining / timeMs)) : 0);
	const isLow = $derived(phase === 'answering' && remaining < timeMs * 0.3);
	const letters = ['A', 'B', 'C', 'D'];
</script>

<svelte:window onkeydown={onKeydown} />

<div class="quiz-wrap">
	<section class="sheet quiz-card">
		<div class="timer-track" aria-hidden="true">
			<div
				class="timer-fill"
				class:low={isLow}
				style="transform: scaleX({phase === 'answering' ? ratio : 0})"
			></div>
		</div>

		<div class="quiz-meta">
			<div class="quiz-meta-left">
				<span class="quiz-progress">Question {index + 1} of {total}</span>
				<span class="quiz-category">{category}</span>
			</div>
			<div class="quiz-status" class:low={isLow}>
				{#if answeredCount && phase === 'answering'}
					<span>{answeredCount.count}/{answeredCount.total} answered</span>
				{:else if phase === 'answering'}
					<Icon name="clock" size={14} />
					<span>{Math.ceil(remaining / 1000)}s</span>
				{:else}
					<span>Reveal</span>
				{/if}
			</div>
		</div>

		<h2 class="quiz-question">{question}</h2>

		<div class="choices" role="group" aria-label="Answer choices">
			{#each choices as choice, i (i)}
				{@const isCorrect = reveal !== null && i === reveal.correctIndex}
				{@const isMyWrong = reveal !== null && i === selected && !isCorrect}
				{@const isSelected = reveal === null && i === selected}
				<button
					type="button"
					class="choice-btn"
					class:selected={isSelected}
					class:correct={isCorrect}
					class:wrong={isMyWrong}
					class:dimmed={reveal !== null && !isCorrect && i !== selected}
					disabled={phase !== 'answering' || selected !== null}
					onclick={() => onAnswer(i)}
				>
					<span class="keycap choice-key">{letters[i]}</span>
					<span class="choice-text">{choice}</span>
					{#if isCorrect}
						<span class="choice-mark good"><Icon name="check" size={16} /></span>
					{:else if isMyWrong}
						<span class="choice-mark bad"><Icon name="x" size={16} /></span>
					{/if}
				</button>
			{/each}
		</div>

		{#if phase === 'reveal' && reveal}
			<div class="reveal-panel" class:good={reveal.myCorrect} class:bad={!reveal.myCorrect}>
				<div class="reveal-headline">
					{#if reveal.myChoice === -1 || reveal.myChoice === null}
						<span>Time expired — answer was {letters[reveal.correctIndex]}</span>
					{:else if reveal.myCorrect}
						<span>Correct</span>
						<span class="reveal-points">+{reveal.myPoints} pts</span>
					{:else}
						<span>Incorrect — answer was {letters[reveal.correctIndex]}</span>
					{/if}
				</div>

				{#if reveal.fact}
					<p class="reveal-fact">{reveal.fact}</p>
				{/if}
			</div>

			{#if reveal.others && reveal.others.length > 0}
				<ul class="others-list">
					{#each reveal.others as o (o.name)}
						<li class="others-row">
							<span class="others-name">{o.name}</span>
							<span class="others-result" class:good={o.correct}>
								{o.choice === null
									? 'No answer'
									: `${letters[o.choice]} · ${o.correct ? `+${o.points} pts` : 'incorrect'}`}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		{/if}

		<div class="quiz-footer">
			<span class="quiz-hint">Press A–D or 1–4 to answer</span>
			{#if onQuit}
				<button type="button" class="btn btn-quiet" onclick={onQuit}>
					<span>Quit match</span>
				</button>
			{/if}
		</div>
	</section>
</div>

<style>
	.quiz-wrap {
		max-width: 680px;
		margin: 8px auto 0;
	}

	.quiz-card {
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

	.quiz-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: 13px;
		color: var(--ink-3);
	}

	.quiz-meta-left {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}

	.quiz-progress {
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.quiz-category {
		padding: 2px 8px;
		border-radius: 5px;
		background: var(--surface-raised);
		color: var(--ink-2);
		font-size: 12px;
		font-weight: 500;
	}

	.quiz-status {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-mono);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.quiz-status.low {
		color: var(--bad);
	}

	.quiz-question {
		margin: 2px 0 4px;
		font-family: var(--font-display);
		font-size: clamp(22px, 3vw, 28px);
		font-weight: 500;
		line-height: 1.26;
		letter-spacing: -0.02em;
		color: var(--ink);
		text-wrap: balance;
	}

	.choices {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.choice-btn {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 48px;
		padding: 10px 14px;
		text-align: left;
		border-radius: var(--radius-control);
		border: 1px solid var(--line-strong);
		background: var(--bg);
		color: var(--ink);
		font-size: 15px;
		line-height: 1.35;
		transition:
			background-color 140ms var(--ease),
			border-color 140ms var(--ease),
			transform 120ms var(--ease),
			opacity 160ms var(--ease);
	}

	.choice-btn:not(:disabled):hover {
		background: var(--surface-raised);
		border-color: rgba(28, 25, 21, 0.32);
	}

	.choice-btn:not(:disabled):active {
		transform: scale(0.99);
	}

	.choice-btn:disabled {
		cursor: default;
	}

	.choice-text {
		flex: 1;
	}

	.choice-btn.selected {
		border-color: var(--accent);
		background: var(--accent-tint);
	}

	.choice-btn.selected .choice-key {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
	}

	.choice-btn.correct {
		border-color: var(--good-line);
		background: var(--good-tint);
	}

	.choice-btn.correct .choice-key {
		background: var(--good);
		border-color: var(--good);
		color: var(--surface);
	}

	.choice-btn.wrong {
		border-color: var(--bad-line);
		background: var(--bad-tint);
	}

	.choice-btn.wrong .choice-key {
		background: var(--bad);
		border-color: var(--bad);
		color: var(--surface);
	}

	.choice-btn.dimmed {
		opacity: 0.55;
	}

	.choice-mark {
		display: inline-flex;
		align-items: center;
		flex-shrink: 0;
	}

	.choice-mark.good {
		color: var(--good);
	}

	.choice-mark.bad {
		color: var(--bad);
	}

	.reveal-panel {
		padding: 14px 16px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.reveal-panel.good {
		border-color: var(--good-line);
		background: var(--good-tint);
	}

	.reveal-panel.bad {
		border-color: var(--bad-line);
		background: var(--bad-tint);
	}

	.reveal-headline {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: 14px;
		font-weight: 500;
	}

	.reveal-panel.good .reveal-headline {
		color: var(--good);
	}

	.reveal-panel.bad .reveal-headline {
		color: var(--bad);
	}

	.reveal-points {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}

	.reveal-fact {
		margin: 0;
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-2);
	}

	.others-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.others-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 36px;
		padding: 0 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
		font-size: 13px;
	}

	.others-name {
		font-weight: 500;
		color: var(--ink);
	}

	.others-result {
		font-variant-numeric: tabular-nums;
		color: var(--ink-3);
	}

	.others-result.good {
		color: var(--good);
		font-weight: 500;
	}

	.quiz-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding-top: 8px;
		border-top: 1px solid var(--line);
	}

	.quiz-hint {
		font-size: 12px;
		color: var(--ink-3);
	}
</style>
