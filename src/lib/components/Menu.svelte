<script lang="ts">
	import type {
		CompetitionFormat,
		DeckCategory,
		PlayerStructure
	} from '../../../shared/types';
	import {
		getDailyChallengeNumber,
		getDailyDateKey,
		type DailyRecord
	} from '../../../shared/daily';
	import type { SavedRoom } from '../net';
	import Icon from './Icon.svelte';

	interface Props {
		name: string;
		category: DeckCategory;
		questionCount: number;
		timePerQuestion: number;
		structure: PlayerStructure;
		format: CompetitionFormat;
		savedRoom: SavedRoom | null;
		dailyRecord: DailyRecord | null;
		onName: (v: string) => void;
		onCategory: (v: DeckCategory) => void;
		onQuestionCount: (v: number) => void;
		onTimePerQuestion: (v: number) => void;
		onStructure: (v: PlayerStructure) => void;
		onFormat: (v: CompetitionFormat) => void;
		onDaily: () => void;
		onSolo: () => void;
		onAi: () => void;
		onHost: () => void;
		onJoin: (code: string) => void;
		onResume: () => void;
	}

	let {
		name,
		category,
		questionCount,
		timePerQuestion,
		structure,
		format,
		savedRoom,
		dailyRecord,
		onName,
		onCategory,
		onQuestionCount,
		onTimePerQuestion,
		onStructure,
		onFormat,
		onDaily,
		onSolo,
		onAi,
		onHost,
		onJoin,
		onResume
	}: Props = $props();

	let joinCode = $state('');

	const todayKey = getDailyDateKey();
	const dailyNum = getDailyChallengeNumber(todayKey);
	const dailyDone = $derived(Boolean(dailyRecord?.completed));
	const dailyInProgress = $derived(
		Boolean(dailyRecord && !dailyRecord.completed && dailyRecord.outcomes.length > 0)
	);
	const dailyScore = $derived(
		dailyRecord ? dailyRecord.outcomes.filter((o) => o === 'correct').length : 0
	);
	const dailyTotal = $derived(dailyRecord?.outcomes.length || 8);

	const categoryOptions: { value: DeckCategory; label: string }[] = [
		{ value: 'trivia', label: 'Trivia' },
		{ value: 'all', label: 'Mixed' },
		{ value: 'movie', label: 'Movies' },
		{ value: 'album', label: 'Albums' }
	];
	const countOptions = [5, 8, 12];
	const timeOptions = [15, 20, 30, 45];
	const structureOptions: { value: PlayerStructure; label: string }[] = [
		{ value: 'ffa', label: 'Free for All' },
		{ value: 'teams', label: 'Teams' }
	];
	const formatOptions: { value: CompetitionFormat; label: string }[] = [
		{ value: 'traditional', label: 'Traditional' },
		{ value: 'elimination', label: 'Elimination' },
		{ value: 'speed', label: 'Speed Race' }
	];

	const formatHint = $derived(
		format === 'traditional'
			? 'Category revealed first · wager 1–10 once each · max 55 pts · no speed bonus.'
			: format === 'elimination'
				? '3 lives · wrong or slowest-when-all-right loses 1 life · Lucky Break saves all.'
				: 'Fastest right answer earns up to 100 pts per round.'
	);
</script>

<section class="menu-hero">
	<h1 class="menu-title">Trivia &amp; name that cover</h1>
	<p class="menu-lead">
		Play the Daily Challenge solo, wager confidence points 1–10 in Traditional, outlast the room in Elimination, or race to name a sharpening cover.
	</p>
</section>

{#if savedRoom}
	<div class="resume-bar">
		<div class="resume-copy">
			<span class="resume-label">Still in a room</span>
			<span class="resume-room">Room {savedRoom.roomId} · {savedRoom.name}</span>
		</div>
		<button class="btn btn-primary" onclick={onResume}>
			<span>Jump back in</span>
			<Icon name="arrow-right" size={16} />
		</button>
	</div>
{/if}

<section class="sheet daily-banner" aria-labelledby="daily-heading">
	<div class="daily-info">
		<div class="daily-eyebrow">
			<Icon name="calendar" size={14} />
			<span>Solo Mode · Daily Challenge #{dailyNum} · {todayKey}</span>
		</div>
		<h2 id="daily-heading" class="daily-title">
			{#if dailyDone}
				Today's official run: {dailyScore}/{dailyTotal}
			{:else}
				8 hard questions · same set for everyone today
			{/if}
		</h2>
		<p class="daily-sub">
			One official attempt per day · spoiler-free shareable results
		</p>
	</div>
	<button class="btn btn-primary" onclick={onDaily}>
		<Icon name={dailyDone ? 'share' : 'sparkles'} size={16} />
		<span>
			{#if dailyDone}
				View &amp; share result
			{:else if dailyInProgress}
				Resume daily ({dailyRecord?.outcomes.length}/8)
			{:else}
				Play Daily Challenge
			{/if}
		</span>
	</button>
</section>

<div class="menu-grid">
	<section class="sheet menu-panel" aria-labelledby="setup-heading">
		<div class="panel-head">
			<h2 id="setup-heading" class="panel-title">Deck &amp; quick race</h2>
			<p class="panel-sub">Set your name, question deck, and clock for solo practice or hosting</p>
		</div>

		<div class="field">
			<label class="field-label" for="triv-name">Your name</label>
			<input
				id="triv-name"
				class="input"
				type="text"
				maxlength="16"
				placeholder="Player"
				value={name}
				oninput={(e) => onName(e.currentTarget.value)}
			/>
		</div>

		<div class="field">
			<span class="field-label" id="triv-deck-label">Deck</span>
			<div class="seg-group" role="group" aria-labelledby="triv-deck-label">
				{#each categoryOptions as opt (opt.value)}
					<button
						type="button"
						class="seg-btn"
						class:active={category === opt.value}
						aria-pressed={category === opt.value}
						onclick={() => onCategory(opt.value)}
					>
						{opt.label}
					</button>
				{/each}
			</div>
		</div>

		<div class="field">
			<span class="field-label" id="triv-count-label">Speed race rounds</span>
			<div class="seg-group" role="group" aria-labelledby="triv-count-label">
				{#each countOptions as n (n)}
					<button
						type="button"
						class="seg-btn"
						class:active={questionCount === n}
						aria-pressed={questionCount === n}
						onclick={() => onQuestionCount(n)}
					>
						{n}
					</button>
				{/each}
			</div>
		</div>

		<div class="field">
			<span class="field-label" id="triv-time-label">Seconds per question</span>
			<div class="seg-group" role="group" aria-labelledby="triv-time-label">
				{#each timeOptions as s (s)}
					<button
						type="button"
						class="seg-btn"
						class:active={timePerQuestion === s}
						aria-pressed={timePerQuestion === s}
						onclick={() => onTimePerQuestion(s)}
					>
						{s}s
					</button>
				{/each}
			</div>
		</div>

		<div class="action-pair">
			<button class="btn btn-ink" onclick={onSolo}>
				<Icon name="play" size={16} />
				<span>Practice solo</span>
			</button>
			<button class="btn" onclick={onAi}>
				<Icon name="cpu" size={16} />
				<span>Race computer</span>
			</button>
		</div>
	</section>

	<section class="sheet menu-panel menu-panel-online" aria-labelledby="online-heading">
		<div class="panel-head">
			<h2 id="online-heading" class="panel-title">Live multiplayer</h2>
			<p class="panel-sub">Teams or Free for All · up to 20 players · adjustable in lobby</p>
		</div>

		<div class="field">
			<span class="field-label" id="triv-structure-label">Player structure</span>
			<div class="seg-group" role="group" aria-labelledby="triv-structure-label">
				{#each structureOptions as opt (opt.value)}
					<button
						type="button"
						class="seg-btn"
						class:active={structure === opt.value}
						aria-pressed={structure === opt.value}
						onclick={() => onStructure(opt.value)}
					>
						{opt.label}
					</button>
				{/each}
			</div>
		</div>

		<div class="field">
			<span class="field-label" id="triv-format-label">Competition format</span>
			<div class="seg-group" role="group" aria-labelledby="triv-format-label">
				{#each formatOptions as opt (opt.value)}
					<button
						type="button"
						class="seg-btn"
						class:active={format === opt.value}
						aria-pressed={format === opt.value}
						onclick={() => onFormat(opt.value)}
					>
						{opt.label}
					</button>
				{/each}
			</div>
			<p class="format-hint">{formatHint}</p>
		</div>

		<button class="btn btn-primary btn-full" onclick={onHost}>
			<Icon name="users" size={16} />
			<span>Open a room</span>
		</button>

		<div class="divider">
			<span>or use a code</span>
		</div>

		<form
			class="join-form"
			onsubmit={(e) => {
				e.preventDefault();
				if (joinCode.trim()) onJoin(joinCode.trim());
			}}
		>
			<label class="field-label" for="triv-join">Room code</label>
			<div class="join-row">
				<input
					id="triv-join"
					class="input input-mono"
					maxlength="8"
					placeholder="TRV42"
					bind:value={joinCode}
				/>
				<button type="submit" class="btn" disabled={!joinCode.trim()}>
					<span>Join</span>
					<Icon name="arrow-right" size={16} />
				</button>
			</div>
		</form>
	</section>
</div>

<style>
	.menu-hero {
		margin: 8px 0 22px;
		max-width: 62ch;
	}

	.menu-title {
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(32px, 5vw, 44px);
		font-weight: 500;
		line-height: 1.08;
		letter-spacing: -0.025em;
		color: var(--ink);
	}

	.menu-lead {
		margin: 10px 0 0;
		font-size: 16px;
		line-height: 1.5;
		color: var(--ink-2);
	}

	.resume-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 18px;
		margin-bottom: 18px;
		border-radius: var(--radius-card);
		border: 1px solid var(--line-strong);
		background: var(--surface);
		box-shadow: var(--shadow-card);
	}

	.resume-copy {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.resume-label {
		font-size: 12px;
		color: var(--ink-3);
	}

	.resume-room {
		font-size: 15px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.daily-banner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18px;
		margin-bottom: 20px;
		padding: 20px 24px;
		border-color: var(--line-strong);
	}

	.daily-info {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.daily-eyebrow {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		font-weight: 500;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}

	.daily-title {
		margin: 0;
		font-family: var(--font-display);
		font-size: 21px;
		font-weight: 500;
		letter-spacing: -0.015em;
		color: var(--ink);
	}

	.daily-sub {
		margin: 0;
		font-size: 13px;
		color: var(--ink-3);
	}

	.menu-grid {
		display: grid;
		grid-template-columns: 1.05fr 0.95fr;
		gap: 20px;
		align-items: start;
	}

	.menu-panel {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}

	.panel-head {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.panel-title {
		margin: 0;
		font-size: 17px;
		font-weight: 500;
		letter-spacing: -0.01em;
		color: var(--ink);
	}

	.panel-sub {
		margin: 0;
		font-size: 13px;
		color: var(--ink-3);
	}

	.field {
		display: flex;
		flex-direction: column;
	}

	.format-hint {
		margin: 8px 0 0;
		font-size: 12px;
		line-height: 1.4;
		color: var(--ink-3);
	}

	.action-pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		padding-top: 4px;
	}

	.divider {
		display: flex;
		align-items: center;
		gap: 12px;
		font-size: 13px;
		color: var(--ink-3);
	}

	.divider::before,
	.divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}

	.join-form {
		display: flex;
		flex-direction: column;
	}

	.join-row {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 10px;
	}

	@media (max-width: 760px) {
		.menu-grid {
			grid-template-columns: 1fr;
		}
		.daily-banner {
			flex-direction: column;
			align-items: stretch;
		}
	}

	@media (max-width: 480px) {
		.resume-bar {
			flex-direction: column;
			align-items: stretch;
		}
		.action-pair {
			grid-template-columns: 1fr;
		}
	}
</style>
