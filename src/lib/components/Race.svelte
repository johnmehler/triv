<script lang="ts">
	import { revealProgress } from '../../../shared/blur';
	import { FRAME_H, FRAME_W, UnblurRenderer } from '../game/unblur';
	import Icon from './Icon.svelte';

	interface RivalResult {
		name: string;
		correct: boolean;
		points: number;
	}

	const LETTERS = ['A', 'B', 'C', 'D'];

	interface Props {
		src: string;
		kind?: 'movie' | 'album';
		/** Local-clock timestamp when the poster time runs out. */
		deadlineTs: number;
		timeMs: number;
		phase: 'answering' | 'reveal';
		locked: boolean;
		correct: boolean;
		points: number;
		choices: string[];
		selected: number | null;
		answer: number | null;
		title: string | null;
		year: number | null;
		index: number;
		total: number;
		answeredCount?: { count: number; total: number } | null;
		rivalNote?: string | null;
		others?: RivalResult[] | null;
		onChoose: (choice: number) => void;
		onQuit?: () => void;
	}

	let {
		src,
		kind = 'movie',
		deadlineTs,
		timeMs,
		phase,
		locked,
		correct,
		points,
		choices,
		selected,
		answer,
		title,
		year,
		index,
		total,
		answeredCount = null,
		rivalNote = null,
		others = null,
		onChoose,
		onQuit
	}: Props = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let remaining = $state(0);
	let loadFailed = $state(false);
	let renderer: UnblurRenderer | null = null;
	/** Set on the first press, before the round state comes back. */
	let pending = $state<number | null>(null);

	const ratio = $derived(timeMs > 0 ? Math.max(0, Math.min(1, remaining / timeMs)) : 0);
	const isLow = $derived(phase === 'answering' && !locked && remaining < timeMs * 0.3);

	function progressNow(): number {
		if (phase === 'reveal' || (locked && correct)) return 1;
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
		const live = phase === 'answering' && !(locked && correct);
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
		if (phase !== 'answering' || locked || pending != null) return;
		if (choice < 0 || choice >= choices.length) return;
		pending = choice;
		onChoose(choice);
	}

	function onKey(e: KeyboardEvent) {
		if (phase !== 'answering' || locked || pending != null) return;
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
			<span class="race-progress">Poster {index + 1} of {total}</span>
			<div class="race-status" class:low={isLow}>
				{#if phase === 'reveal'}
					<span>Sharp</span>
				{:else if locked}
					<span>You're in</span>
				{:else if answeredCount}
					<span>{answeredCount.count} of {answeredCount.total} in</span>
				{:else}
					<Icon name="clock" size={14} />
					<span>{Math.ceil(remaining / 1000)}s</span>
				{/if}
			</div>
		</div>

		<div class="poster-frame">
			<canvas bind:this={canvas} aria-label="Movie poster coming into focus"></canvas>
			{#if loadFailed}
				<p class="poster-missing">This poster didn't load.</p>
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

		<div class="choices" role="group" aria-label="Movie titles">
			{#each choices as label, i (i)}
				<button
					type="button"
					class="choice"
					class:picked={(selected === i || pending === i) && phase === 'answering'}
					class:right={phase === 'reveal' && answer === i}
					class:wrong={phase === 'reveal' && selected === i && answer !== i}
					disabled={phase !== 'answering' || locked || pending != null}
					onpointerdown={(e) => {
						if (e.button !== 0) return;
						pick(i);
					}}
					onclick={() => pick(i)}
				>
					<span class="choice-letter">{LETTERS[i]}</span>
					<span class="choice-label">{label}</span>
				</button>
			{/each}
		</div>

		{#if phase === 'answering'}
			<p class="guess-note" class:good={locked && correct}>
				{#if locked && correct}
					That's it. +{points} pts
				{:else if locked || pending != null}
					Locked in.
				{:else if rivalNote}
					{rivalNote}
				{:else}
					One pick. It locks, and the points run down to zero.
				{/if}
			</p>
		{:else if title}
			<p class="guess-note" class:good={correct} class:bad={!correct}>
				{#if correct}
					You had it. +{points} pts
				{:else}
					It was {title}.
				{/if}
			</p>
		{/if}

		{#if phase === 'reveal' && others && others.length > 0}
			<ul class="others-list">
				{#each others as o (o.name)}
					<li class="others-row">
						<span class="others-name">{o.name}</span>
						<span class="others-result" class:good={o.correct}>
							{o.correct ? `+${o.points} pts` : 'Missed'}
						</span>
					</li>
				{/each}
			</ul>
		{/if}

		<div class="race-footer">
			<span class="race-hint">A–D or 1–4 · one pick</span>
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
		max-width: 560px;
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
		line-height: 1.25;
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
