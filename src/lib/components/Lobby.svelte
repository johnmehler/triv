<script lang="ts">
	import type { RoomPlayerInfo } from '../net';
	import type { RoomSettings } from '../../../shared/types';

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
</script>

<div class="triv-card triv-center">
	<p class="triv-muted" style="margin: 0">Share this code to join</p>
	<div class="room-code">{roomId}</div>
	<p class="triv-muted" style="margin: 0">
		{settings.questionCount} questions · {settings.timePerQuestionMs / 1000}s each
	</p>

	<ul class="player-list">
		{#each players as p (p.id)}
			<li class="player-row">
				<span class="player-name">
					<span class="status-dot" class:off={!p.connected}></span>{p.name}{#if p.id === hostId}
						<span class="triv-muted"> (host)</span>
					{/if}
				</span>
				<span class="player-score">{p.score}</span>
			</li>
		{/each}
	</ul>

	{#if isHost}
		<button
			class="triv-btn triv-btn-primary"
			disabled={players.filter((p) => p.connected).length < 2}
			onclick={onStart}
		>
			Start game
		</button>
	{:else}
		<p class="triv-muted triv-center">Waiting for the host to start…</p>
	{/if}

	<button class="triv-btn triv-btn-danger" onclick={onLeave}>Leave room</button>
</div>
