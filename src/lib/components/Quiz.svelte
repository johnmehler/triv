<script lang="ts">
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
		onAnswer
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

	const pct = $derived(timeMs > 0 ? Math.min(100, (remaining / timeMs) * 100) : 0);
	const letters = ['A', 'B', 'C', 'D'];
</script>

<svelte:window onkeydown={onKeydown} />

<div class="triv-card">
	<div class="quiz-meta">
		<span>Question {index + 1} / {total}</span>
		<span class="quiz-category">{category}</span>
		<span>
			{#if answeredCount && phase === 'answering'}
				{answeredCount.count}/{answeredCount.total} answered
			{:else}
				{Math.ceil(remaining / 1000)}s
			{/if}
		</span>
	</div>

	<div class="timer-track">
		<div class="timer-fill" class:low={remaining < timeMs * 0.3} style="width: {pct}%"></div>
	</div>

	<h2 class="quiz-question">{question}</h2>

	{#each choices as choice, i (i)}
		{@const isCorrect = reveal !== null && i === reveal.correctIndex}
		{@const isMyWrong = reveal !== null && i === selected && !isCorrect}
		<button
			class="choice-btn"
			class:correct={isCorrect}
			class:wrong={isMyWrong}
			class:dimmed={reveal !== null && !isCorrect && i !== selected}
			disabled={phase !== 'answering' || selected !== null}
			onclick={() => onAnswer(i)}
		>
			<span class="choice-key">{letters[i]}</span>
			<span>{choice}</span>
		</button>
	{/each}

	{#if phase === 'reveal' && reveal}
		<div class="reveal-banner" class:good={reveal.myCorrect} class:bad={!reveal.myCorrect}>
			{#if reveal.myChoice === -1 || reveal.myChoice === null}
				Time's up — the answer was {letters[reveal.correctIndex]}
			{:else if reveal.myCorrect}
				Correct! +{reveal.myPoints}
			{:else}
				Wrong — the answer was {letters[reveal.correctIndex]}
			{/if}
		</div>

		{#if reveal.fact}
			<p class="reveal-fact">{reveal.fact}</p>
		{/if}

		{#if reveal.others && reveal.others.length > 0}
			<ul class="player-list" style="margin-top: 14px">
				{#each reveal.others as o (o.name)}
					<li class="player-row">
						<span class="player-name">{o.name}</span>
						<span class="player-score">
							{o.choice === null ? 'no answer' : `${letters[o.choice]} · ${o.correct ? `+${o.points}` : 'wrong'}`}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>
