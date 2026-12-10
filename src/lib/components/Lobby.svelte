<script lang="ts">
	import type { RoomPlayerInfo } from '../net';
	import type { RoomSettings } from '../../../shared/types';
	import Icon from './Icon.svelte';

	interface Props {
		roomId: string;
		players: RoomPlayerInfo[];
		hostId: string | null;
		settings: RoomSettings;
		isHost: boolean;
		onStart: () => void;
		onLeave: () => void;
	}

	let { roomId, players, hostId, settings, isHost, onStart, onLeave }: Props = $props();
	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | null = null;

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(roomId);
			copied = true;
			if (copyTimer) clearTimeout(copyTimer);
			copyTimer = setTimeout(() => (copied = false), 1800);
		} catch {
			// clipboard unavailable
		}
	}

	const connectedCount = $derived(players.filter((p) => p.connected).length);
	const deckLabel = $derived(
		settings.category === 'movie'
			? 'Movies'
			: settings.category === 'album'
				? 'Albums'
				: 'Movies & albums'
	);
</script>

<div class="lobby-wrap">
	<section class="sheet lobby-card">
		<div class="lobby-head">
			<div>
				<p class="lobby-caption">Room code</p>
				<div class="room-code">{roomId}</div>
			</div>
			<button type="button" class="btn" onclick={copyCode}>
				<Icon name={copied ? 'check' : 'copy'} size={16} />
				<span>{copied ? 'Copied' : 'Copy code'}</span>
			</button>
		</div>

		<p class="lobby-meta">
			{deckLabel} · {settings.questionCount} rounds · {settings.timePerQuestionMs / 1000}s to sharpen · {players.length}/6 players
		</p>

		<div class="roster-section">
			<h2 class="roster-heading">Who's here</h2>
			<ul class="roster-list">
				{#each players as p (p.id)}
					<li class="roster-row">
						<span class="roster-player">
							<span class="dot" class:offline={!p.connected} title={p.connected ? 'Connected' : 'Disconnected'}></span>
							<span class="roster-name">{p.name}</span>
							{#if p.id === hostId}
								<span class="role-tag">Host</span>
							{/if}
						</span>
						<span class="roster-score">{p.score} pts</span>
					</li>
				{/each}
			</ul>
		</div>

		<div class="lobby-actions">
			{#if isHost}
				<button
					class="btn btn-primary btn-full"
					disabled={connectedCount < 2}
					onclick={onStart}
				>
					<Icon name="play" size={16} />
					<span>Start the race</span>
				</button>
				{#if connectedCount < 2}
					<p class="lobby-hint">Wait for one more person.</p>
				{/if}
			{:else}
				<p class="lobby-wait">Waiting on the host.</p>
			{/if}

			<button class="btn btn-quiet btn-danger btn-full" onclick={onLeave}>
				<Icon name="log-out" size={16} />
				<span>Leave room</span>
			</button>
		</div>
	</section>
</div>

<style>
	.lobby-wrap {
		max-width: 560px;
		margin: 12px auto 0;
	}

	.lobby-card {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.lobby-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding-bottom: 16px;
		border-bottom: 1px solid var(--line);
	}

	.lobby-caption {
		margin: 0 0 4px;
		font-size: 13px;
		color: var(--ink-3);
	}

	.room-code {
		font-family: var(--font-mono);
		font-size: 28px;
		font-weight: 500;
		letter-spacing: 0.14em;
		line-height: 1.1;
		color: var(--ink);
	}

	.lobby-meta {
		margin: 0;
		font-size: 13px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	.roster-section {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.roster-heading {
		margin: 0;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-2);
	}

	.roster-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.roster-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-control);
		border: 1px solid var(--line);
		background: var(--bg);
	}

	.roster-player {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--good);
		flex-shrink: 0;
	}

	.dot.offline {
		background: var(--ink-3);
		opacity: 0.45;
	}

	.roster-name {
		font-weight: 500;
		color: var(--ink);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.role-tag {
		font-size: 12px;
		color: var(--ink-3);
		padding: 2px 8px;
		border-radius: 4px;
		background: var(--surface-raised);
	}

	.roster-score {
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}

	.lobby-actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-top: 4px;
	}

	.lobby-hint,
	.lobby-wait {
		margin: 0;
		text-align: center;
		font-size: 13px;
		color: var(--ink-3);
	}
</style>
