<script lang="ts">
	import type { DeckCategory } from '../../../shared/types';
	import type { SavedRoom } from '../net';
	import Icon from './Icon.svelte';

	interface Props {
		name: string;
		category: DeckCategory;
		questionCount: number;
		timePerQuestion: number;
		savedRoom: SavedRoom | null;
		onName: (v: string) => void;
		onCategory: (v: DeckCategory) => void;
		onQuestionCount: (v: number) => void;
		onTimePerQuestion: (v: number) => void;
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
		savedRoom,
		onName,
		onCategory,
		onQuestionCount,
		onTimePerQuestion,
		onSolo,
		onAi,
		onHost,
		onJoin,
		onResume
	}: Props = $props();

	let joinCode = $state('');

	const categoryOptions: { value: DeckCategory; label: string }[] = [
		{ value: 'all', label: 'Mixed' },
		{ value: 'movie', label: 'Movies' },
		{ value: 'album', label: 'Albums' }
	];
	const countOptions = [5, 8, 12];
	const timeOptions = [15, 20, 30, 45];
</script>

<section class="menu-hero">
	<h1 class="menu-title">Name that cover</h1>
	<p class="menu-lead">
		A movie poster or album cover starts as a blur and sharpens on a clock. Pick one title. It locks, and the points run down to zero with the clock.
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

<div class="menu-grid">
	<section class="sheet menu-panel" aria-labelledby="setup-heading">
		<div class="panel-head">
			<h2 id="setup-heading" class="panel-title">Set the race</h2>
			<p class="panel-sub">Same clock whether you're alone or hosting</p>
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
			<span class="field-label" id="triv-count-label">Rounds</span>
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
			<span class="field-label" id="triv-time-label">Seconds to sharpen</span>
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
				<span>Play alone</span>
			</button>
			<button class="btn" onclick={onAi}>
				<Icon name="cpu" size={16} />
				<span>Race the computer</span>
			</button>
		</div>
	</section>

	<section class="sheet menu-panel menu-panel-online" aria-labelledby="online-heading">
		<div class="panel-head">
			<h2 id="online-heading" class="panel-title">With other people</h2>
			<p class="panel-sub">Up to six players, one poster, one clock</p>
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
		margin: 8px 0 28px;
		max-width: 58ch;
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
		margin-bottom: 20px;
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

	.menu-grid {
		display: grid;
		grid-template-columns: 1.15fr 0.85fr;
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
