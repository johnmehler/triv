<script lang="ts">
	import { revealProgress } from '../../../shared/blur';
	import type { CompetitionFormat, PlayerStructure } from '../../../shared/types';
	import { FRAME_H, FRAME_W, UnblurRenderer } from '../game/unblur';
	import Icon from './Icon.svelte';

	interface RivalResult {
		name: string;
		correct: boolean;
		points: number;
		wager?: number | null;
		lives?: number;
		lifeDelta?: number;
		eliminatedNow?: boolean;
		responseMs?: number | null;
	}

	interface SurvivalItem {
		id: string;
		name: string;
		lives: number;
		eliminated: boolean;
		you?: boolean;
	}

	const LETTERS = ['A', 'B', 'C', 'D'];

	interface Props {
		contentKind?: 'poster' | 'trivia';
		format?: CompetitionFormat;
		structure?: PlayerStructure;
		src?: string | null;
		kind?: 'movie' | 'album';
		trivia?: { id: string; category: string; question: string; fact?: string | null } | null;
		/** Local-clock timestamp when the round time runs out. */
		deadlineTs: number;
		timeMs: number;
		phase: 'answering' | 'reveal';
		locked: boolean;
		correct: boolean;
		points: number;
		wager?: number | null;
		myLives?: number;
		myEliminated?: boolean;
		luckyBreak?: boolean;
		slowestLoserName?: string | null;
		survivalStrip?: SurvivalItem[];
		isCaptain?: boolean;
		captainName?: string | null;
		suggestionsByChoice?: Record<number, string[]>;
		mySuggestedChoice?: number | null;
		choices: string[];
		selected: number | null;
		answer: number | null;
		title: string | null;
		year: number | null;
		fact?: string | null;
		index: number;
		total: number;
		answeredCount?: { count: number; total: number } | null;
		rivalNote?: string | null;
		others?: RivalResult[] | null;
		onChoose: (choice: number) => void;
		onSuggest?: (choice: number) => void;
		onQuit?: () => void;
	}

	let {
		contentKind = 'poster',
		format = 'speed',
		structure = 'ffa',
		src = null,
		kind = 'movie',
		trivia = null,
		deadlineTs,
		timeMs,
		phase,
		locked,
		correct,
		points,
		wager = null,
		myLives = 3,
		myEliminated = false,
		luckyBreak = false,
		slowestLoserName = null,
		survivalStrip = [],
		isCaptain = true,
		captainName = null,
		suggestionsByChoice = {},
		mySuggestedChoice = null,
		choices,
		selected,
		answer,
		title,
		year,
		fact = null,
		index,
		total,
		answeredCount = null,
		rivalNote = null,
		others = null,
		onChoose,
		onSuggest,
		onQuit
	}: Props = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let remaining = $state(0);
	let loadFailed = $state(false);
	let renderer: UnblurRenderer | null = null;
	/** Set on the first press by the acting player, before the round state comes back. */
	let pending = $state<number | null>(null);

	const ratio = $derived(timeMs > 0 ? Math.max(0, Math.min(1, remaining / timeMs)) : 0);
	const isLow = $derived(phase === 'answering' && !locked && !myEliminated && remaining < timeMs * 0.3);
	const canSubmitFinal = $derived(
		phase === 'answering' && !locked && !myEliminated && (structure === 'ffa' || isCaptain)
	);
	const canSuggest = $derived(
		phase === 'answering' && !locked && !myEliminated && structure === 'teams' && !isCaptain
	);

	function progressNow(): number {
		if (phase === 'reveal' || (locked && correct && format !== 'elimination')) return 1;
		return revealProgress(Date.now() - (deadlineTs - timeMs), timeMs);
	}

	$effect(() => {
		if (phase !== 'answering' || locked) {
			remaining = 0;
			return;
		}
		remaining = Math.max(0, deadlineTs - Date.now());
		const iv = setInterval(() => {
			remaining = Math.max(0, deadlineTs - Date.now());
		}, 100);
		return () => clearInterval(iv);
	});

	$effect(() => {
		if (contentKind !== 'poster') return;
		const el = canvas;
		const imageSrc = src;
		const imageKind = kind;
		renderer = null;
		if (!el || !imageSrc) return;

		loadFailed = false;
		el.width = FRAME_W;
		el.height = FRAME_H;
		const img = new Image();
		let dead = false;

		img.onload = () => {
			if (dead) return;
			const next = new UnblurRenderer();
			next.load(img, imageKind === 'album' ? 'contain' : 'cover');
			renderer = next;
			next.paint(el, progressNow());
		};
		img.onerror = () => {
			if (!dead) loadFailed = true;
		};
		img.src = imageSrc;

		return () => {
			dead = true;
		};
	});

	$effect(() => {
		if (contentKind !== 'poster') return;
		const live = phase === 'answering' && !(locked && correct && format !== 'elimination');
		const el = canvas;
		if (!el) return;

		let raf = 0;
		const loop = () => {
			renderer?.paint(el, progressNow());
			if (live) raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(raf);
	});

	$effect(() => {
		index;
		pending = null;
	});

	function pick(choice: number) {
		if (choice < 0 || choice >= choices.length) return;
		if (canSubmitFinal && pending == null) {
			pending = choice;
			onChoose(choice);
		} else if (canSuggest) {
			onSuggest?.(choice);
		}
	}

	function onKey(e: KeyboardEvent) {
		if (phase !== 'answering' || locked || pending != null || myEliminated) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const key = e.key.toLowerCase();
		const map: Record<string, number> = { '1': 0, a: 0, '2': 1, b: 1, '3': 2, c: 2, '4': 3, d: 3 };
		const choice = map[key];
		if (choice == null) return;
		e.preventDefault();
		pick(choice);
	}
</script>

<svelte:window onkeydown={onKey} />

<div class="race-wrap">
	<section class="sheet race-card">
		<div class="timer-track" aria-hidden="true">
			<div
				class="timer-fill"
				class:low={isLow}
				style="transform: scaleX({phase === 'answering' && !locked ? ratio : 0})"
			></div>
		</div>

		<div class="race-meta">
			<span class="race-progress">
				{#if format === 'elimination'}
					Round {index + 1} · Survival
				{:else if contentKind === 'trivia'}
					Question {index + 1} of {total}
				{:else}
					Poster {index + 1} of {total}
				{/if}
			</span>
			<div class="race-status" class:low={isLow}>
				{#if phase === 'reveal'}
					<span>{contentKind === 'poster' ? 'Sharp' : 'Revealed'}</span>
				{:else if myEliminated}
					<span>Spectating</span>
				{:else if locked}
					<span>Locked in</span>
				{:else if answeredCount}
					<span>{answeredCount.count} of {answeredCount.total} in · {Math.ceil(remaining / 1000)}s</span>
				{:else}
					<Icon name="clock" size={14} />
					<span>{Math.ceil(remaining / 1000)}s</span>
				{/if}
			</div>
		</div>

		{#if format === 'traditional' && wager != null}
			<div class="format-bar traditional-bar">
				<span>Wager: <strong>{wager} pts</strong></span>
				<span class="format-sub">No speed bonus</span>
			</div>
		{:else if format === 'elimination'}
			<div class="survival-panel">
				{#if myEliminated}
					<div class="elim-banner">You are eliminated — watching the remaining contenders</div>
				{:else}
					<div class="my-lives">
						<span>{structure === 'teams' ? 'Team lives:' : 'Your lives:'}</span>
						<span class="hearts" aria-label="{myLives} lives remaining">
							{'♥'.repeat(Math.max(0, myLives))}{'♡'.repeat(Math.max(0, 3 - myLives))}
						</span>
					</div>
				{/if}

				{#if survivalStrip.length > 0}
					<div class="survival-strip">
						{#each survivalStrip as s (s.id)}
							<span class="surv-pill" class:out={s.eliminated} class:you={s.you}>
								<span class="surv-name">{s.name}</span>
								<span class="surv-hearts">
									{s.eliminated ? 'Out' : '♥'.repeat(Math.max(0, s.lives))}
								</span>
							</span>
						{/each}
					</div>
				{/if}
			</div>
		{/if}

		{#if structure === 'teams' && !myEliminated}
			<div class="captain-bar" class:you={isCaptain}>
				<Icon name="crown" size={14} />
				<span>
					{#if isCaptain}
						You're Captain this round — your pick locks for the team
					{:else}
						Captain: {captainName ?? 'Teammate'} — tap a choice to suggest
					{/if}
				</span>
			</div>
		{/if}

		{#if contentKind === 'trivia' && trivia}
			<div class="trivia-box">
				<span class="cat-pill">{trivia.category}</span>
				<h2 class="trivia-question">{trivia.question}</h2>
			</div>
		{:else}
			<div class="poster-frame">
				<canvas bind:this={canvas} aria-label="Cover coming into focus"></canvas>
				{#if loadFailed}
					<p class="poster-missing">This cover didn't load.</p>
				{/if}
				{#if phase === 'reveal' && title}
					<div class="poster-caption">
						<p class="poster-title">{title}</p>
						{#if year}
							<p class="poster-year">{year}</p>
						{/if}
					</div>
				{/if}
			</div>
		{/if}

		<div class="choices" role="group" aria-label="Answer choices">
			{#each choices as label, i (i)}
				{@const suggs = suggestionsByChoice[i] ?? []}
				<button
					type="button"
					class="choice"
					class:picked={phase === 'answering' &&
						(selected === i || pending === i || (canSuggest && mySuggestedChoice === i))}
					class:right={phase === 'reveal' && answer === i}
					class:wrong={phase === 'reveal' && selected === i && answer !== i}
					disabled={phase !== 'answering' || myEliminated || locked || (canSubmitFinal && pending != null)}
					onpointerdown={(e) => {
						if (e.button !== 0 || canSuggest) return;
						pick(i);
					}}
					onclick={() => pick(i)}
				>
					<span class="choice-letter">{LETTERS[i]}</span>
					<span class="choice-label">{label}</span>
					{#if suggs.length > 0 && phase === 'answering'}
						<span class="sugg-badges">
							{#each suggs as sName (sName)}
								<span class="sugg-pill">{sName}</span>
							{/each}
						</span>
					{/if}
				</button>
			{/each}
		</div>

		{#if phase === 'answering'}
			<p class="guess-note" class:good={locked && correct && format !== 'elimination'}>
				{#if myEliminated}
					Eliminated contenders watch from the sidelines.
				{:else if locked && format === 'elimination'}
					Answer locked. Waiting for the rest of the room…
				{:else if locked && format === 'traditional'}
					Locked in ({wager ?? 1} pts at stake).
				{:else if locked && correct}
					That's it. +{points} pts
				{:else if locked || pending != null}
					Locked in.
				{:else if canSuggest}
					Tap an option to suggest it to your captain.
				{:else if rivalNote}
					{rivalNote}
				{:else if format === 'traditional'}
					One pick. Correct earns your {wager ?? 1}-pt wager; wrong or blank earns 0.
				{:else if format === 'elimination'}
					Wrong or blank loses 1 life. If everyone's right, the slowest loses 1 life.
				{:else}
					One pick. It locks, and the points run down to zero.
				{/if}
			</p>
		{:else}
			{#if format === 'elimination' && luckyBreak}
				<div class="lucky-break-banner">
					<strong>Lucky Break!</strong> Every remaining contender would have been eliminated — nobody loses a life!
				</div>
			{:else if format === 'elimination' && slowestLoserName}
				<div class="slowest-banner">
					Everyone answered right — <strong>{slowestLoserName}</strong> was last and loses 1 life.
				</div>
			{/if}

			{#if title || (contentKind === 'trivia' && answer != null)}
				{@const revealTitle = title ?? choices[answer ?? 0]}
				<p class="guess-note" class:good={correct} class:bad={!correct && !myEliminated}>
					{#if myEliminated}
						Answer: {revealTitle}.
					{:else if format === 'traditional'}
						{#if correct}
							You had it. +{points} pts (wagered {wager ?? points})
						{:else}
							It was {revealTitle}. 0 pts
						{/if}
					{:else if format === 'elimination'}
						{#if luckyBreak}
							Saved by Lucky Break! Answer: {revealTitle}.
						{:else if correct && !slowestLoserName}
							Safe! It was {revealTitle}.
						{:else if correct}
							It was {revealTitle}.
						{:else}
							Missed — it was {revealTitle}.
						{/if}
					{:else if correct}
						You had it. +{points} pts
					{:else}
						It was {revealTitle}.
					{/if}
				</p>
			{/if}

			{#if fact}
				<p class="reveal-fact">{fact}</p>
			{/if}
		{/if}

		{#if phase === 'reveal' && others && others.length > 0}
			<ul class="others-list">
				{#each others as o (o.name)}
					<li class="others-row">
						<span class="others-name">{o.name}</span>
						<span class="others-result" class:good={o.correct} class:bad={format === 'elimination' && (o.lifeDelta ?? 0) < 0}>
							{#if format === 'elimination'}
								{#if o.eliminatedNow}
									Eliminated!
								{:else if (o.lifeDelta ?? 0) < 0}
									-1 life · {'♥'.repeat(Math.max(0, o.lives ?? 0))}
								{:else}
									Safe · {'♥'.repeat(Math.max(0, o.lives ?? 0))}
								{/if}
							{:else if format === 'traditional'}
								{o.correct ? `+${o.points} pts` : '0 pts'} (wager {o.wager ?? '?'})
							{:else}
								{o.correct ? `+${o.points} pts` : 'Missed'}
							{/if}
						</span>
					</li>
				{/each}
			</ul>
		{/if}

		<div class="race-footer">
			<span class="race-hint">
				{canSuggest ? 'Tap or A–D to suggest' : 'A–D or 1–4 · one pick'}
			</span>
			{#if onQuit}
				<button type="button" class="btn btn-quiet" onclick={onQuit}>
					<span>Leave</span>
				</button>
			{/if}
		</div>
	</section>
</div>

<style>
	.race-wrap {
		max-width: 580px;
		margin: 8px auto 0;
	}

	.race-card {
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		gap: 14px;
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

	.race-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: 13px;
		color: var(--ink-3);
	}

	.race-progress {
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.race-status {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-mono);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.race-status.low {
		color: var(--bad);
	}

	.format-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 8px 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
		font-size: 13px;
		color: var(--ink);
	}

	.format-sub {
		color: var(--ink-3);
		font-size: 12px;
	}

	.survival-panel {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 12px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
	}

	.my-lives {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
	}

	.hearts {
		color: var(--bad);
		letter-spacing: 0.1em;
		font-size: 15px;
	}

	.elim-banner {
		font-size: 13px;
		font-weight: 500;
		color: var(--bad);
		text-align: center;
	}

	.survival-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.surv-pill {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 9px;
		border-radius: 999px;
		border: 1px solid var(--line);
		background: var(--surface);
		font-size: 12px;
	}

	.surv-pill.you {
		border-color: var(--line-strong);
		font-weight: 500;
	}

	.surv-pill.out {
		opacity: 0.45;
		text-decoration: line-through;
	}

	.surv-hearts {
		color: var(--bad);
		font-size: 11px;
	}

	.surv-pill.out .surv-hearts {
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

	.trivia-box {
		padding: 20px;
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

	.trivia-question {
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(20px, 3.2vw, 26px);
		font-weight: 500;
		line-height: 1.25;
		letter-spacing: -0.015em;
		color: var(--ink);
	}

	.poster-frame {
		position: relative;
		width: min(100%, 380px);
		margin: 0 auto;
		aspect-ratio: 2 / 3;
		border-radius: 8px;
		overflow: hidden;
		background: #1c1915;
	}

	canvas {
		width: 100%;
		height: 100%;
		display: block;
	}

	.poster-missing {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		padding: 16px;
		text-align: center;
		color: #f6f3ec;
		font-size: 14px;
	}

	.poster-caption {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 28px 16px 14px;
		background: linear-gradient(transparent, rgba(20, 17, 14, 0.88));
		color: #f6f1e7;
	}

	.poster-title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	.poster-year {
		margin: 4px 0 0;
		font-size: 13px;
		opacity: 0.8;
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

	.choice.picked {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 12%, var(--bg));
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
		flex: 1;
		line-height: 1.25;
	}

	.sugg-badges {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 4px;
		justify-content: flex-end;
	}

	.sugg-pill {
		font-size: 11px;
		padding: 2px 7px;
		border-radius: 999px;
		background: var(--accent-tint);
		color: var(--accent);
		font-weight: 500;
	}

	.lucky-break-banner,
	.slowest-banner {
		padding: 10px 12px;
		border-radius: var(--radius-control);
		font-size: 13px;
		line-height: 1.4;
	}

	.lucky-break-banner {
		border: 1px solid var(--good-line);
		background: var(--good-tint);
		color: var(--good);
	}

	.slowest-banner {
		border: 1px solid var(--bad-line);
		background: var(--bad-tint);
		color: var(--bad);
	}

	.guess-note {
		margin: 0;
		min-height: 1.3em;
		font-size: 14px;
		color: var(--ink-2);
	}

	.guess-note.good {
		color: var(--good);
		font-weight: 500;
	}

	.guess-note.bad {
		color: var(--bad);
		font-weight: 500;
	}

	.reveal-fact {
		margin: 0;
		font-size: 13px;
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

	.others-result.bad {
		color: var(--bad);
		font-weight: 500;
	}

	.race-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding-top: 8px;
		border-top: 1px solid var(--line);
	}

	.race-hint {
		font-size: 12px;
		color: var(--ink-3);
	}
</style>
