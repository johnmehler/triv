<script lang="ts">
	import type { RoomPlayerInfo, TeamPublic } from '../net';
	import type {
		CompetitionFormat,
		DeckCategory,
		PlayerStructure,
		RoomSettings
	} from '../../../shared/types';
	import Icon from './Icon.svelte';

	interface Props {
		roomId: string;
		playerId: string;
		players: RoomPlayerInfo[];
		teams: TeamPublic[];
		hostId: string | null;
		settings: RoomSettings;
		isHost: boolean;
		onUpdateSettings: (next: Partial<RoomSettings>) => void;
		onJoinTeam: (teamId: string) => void;
		onAddTeam: () => void;
		onRemoveTeam: (teamId: string) => void;
		onRenameTeam: (teamId: string, name: string) => void;
		onAutoBalance: () => void;
		onStart: () => void;
		onLeave: () => void;
	}

	let {
		roomId,
		playerId,
		players,
		teams,
		hostId,
		settings,
		isHost,
		onUpdateSettings,
		onJoinTeam,
		onAddTeam,
		onRemoveTeam,
		onRenameTeam,
		onAutoBalance,
		onStart,
		onLeave
	}: Props = $props();

	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | null = null;
	let editingTeamId = $state<string | null>(null);
	let editingTeamName = $state('');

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

	function startRename(team: TeamPublic) {
		editingTeamId = team.id;
		editingTeamName = team.name;
	}

	function commitRename(teamId: string) {
		if (editingTeamName.trim()) {
			onRenameTeam(teamId, editingTeamName.trim());
		}
		editingTeamId = null;
	}

	const structure = $derived<PlayerStructure>(settings.structure ?? 'ffa');
	const format = $derived<CompetitionFormat>(settings.format ?? 'speed');
	const category = $derived<DeckCategory>(settings.category ?? 'all');

	const connectedCount = $derived(players.filter((p) => p.connected).length);
	const playerById = $derived(new Map(players.map((p) => [p.id, p])));
	const myTeamId = $derived(playerById.get(playerId)?.teamId ?? null);

	const activeTeamCount = $derived(
		teams.filter((t) => t.memberIds.some((pid) => playerById.get(pid)?.connected)).length
	);

	const canStart = $derived(
		structure === 'teams' ? connectedCount >= 2 && activeTeamCount >= 2 : connectedCount >= 2
	);

	const deckLabel = $derived(
		category === 'trivia'
			? 'General Trivia'
			: category === 'movie'
				? 'Movies'
				: category === 'album'
					? 'Albums'
					: 'Movies & albums'
	);

	const formatLabel = $derived(
		format === 'traditional'
			? 'Traditional (Confidence 1–10)'
			: format === 'elimination'
				? 'Elimination (3 Lives)'
				: 'Speed Race'
	);

	const roundLabel = $derived(
		format === 'traditional'
			? '10 rounds · max 55 pts'
			: format === 'elimination'
				? 'Until last standing'
				: `${settings.questionCount} rounds`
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

		{#if isHost}
			<div class="host-controls">
				<div class="control-row">
					<div class="field">
						<span class="field-label">Player structure</span>
						<div class="seg-group">
							<button
								type="button"
								class="seg-btn"
								class:active={structure === 'ffa'}
								onclick={() => onUpdateSettings({ structure: 'ffa' })}
							>
								Free for All
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={structure === 'teams'}
								onclick={() => onUpdateSettings({ structure: 'teams' })}
							>
								Teams
							</button>
						</div>
					</div>

					<div class="field">
						<span class="field-label">Competition format</span>
						<div class="seg-group">
							<button
								type="button"
								class="seg-btn"
								class:active={format === 'traditional'}
								onclick={() => onUpdateSettings({ format: 'traditional', questionCount: 10 })}
							>
								Traditional
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={format === 'elimination'}
								onclick={() => onUpdateSettings({ format: 'elimination' })}
							>
								Elimination
							</button>
							<button
								type="button"
								class="seg-btn"
								class:active={format === 'speed'}
								onclick={() => onUpdateSettings({ format: 'speed' })}
							>
								Speed
							</button>
						</div>
					</div>
				</div>

				<div class="control-row">
					<div class="field">
						<span class="field-label">Deck</span>
						<div class="seg-group">
							{#each [
								{ value: 'trivia', label: 'Trivia' },
								{ value: 'all', label: 'Mixed' },
								{ value: 'movie', label: 'Movies' },
								{ value: 'album', label: 'Albums' }
							] as opt (opt.value)}
								<button
									type="button"
									class="seg-btn"
									class:active={category === opt.value}
									onclick={() => onUpdateSettings({ category: opt.value as DeckCategory })}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<div class="field">
						<span class="field-label">Timer</span>
						<div class="seg-group">
							{#each [15, 20, 30, 45] as s (s)}
								<button
									type="button"
									class="seg-btn"
									class:active={settings.timePerQuestionMs === s * 1000}
									onclick={() => onUpdateSettings({ timePerQuestionMs: s * 1000 })}
								>
									{s}s
								</button>
							{/each}
						</div>
					</div>
				</div>

				{#if format === 'speed'}
					<div class="field">
						<span class="field-label">Rounds</span>
						<div class="seg-group">
							{#each [5, 8, 12] as n (n)}
								<button
									type="button"
									class="seg-btn"
									class:active={settings.questionCount === n}
									onclick={() => onUpdateSettings({ questionCount: n })}
								>
									{n} rounds
								</button>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		{/if}

		<p class="lobby-meta">
			{structure === 'teams' ? 'Teams' : 'Free for All'} · {formatLabel} · {deckLabel} · {roundLabel} · {settings.timePerQuestionMs / 1000}s · {players.length}/20 players
		</p>

		{#if structure === 'teams'}
			<div class="teams-section">
				<div class="teams-bar">
					<div>
						<h2 class="roster-heading">Teams</h2>
						<p class="teams-note">Captains rotate each round to lock the team's final answer.</p>
					</div>
					{#if isHost}
						<div class="teams-tools">
							<button type="button" class="btn btn-quiet" onclick={onAutoBalance}>
								<Icon name="shuffle" size={14} />
								<span>Balance</span>
							</button>
							{#if teams.length < 6}
								<button type="button" class="btn btn-quiet" onclick={onAddTeam}>
									<Icon name="plus" size={14} />
									<span>Add team</span>
								</button>
							{/if}
						</div>
					{/if}
				</div>

				<div class="teams-grid">
					{#each teams as team (team.id)}
						{@const isMine = myTeamId === team.id}
						<div class="team-card" class:mine={isMine}>
							<div class="team-head">
								{#if editingTeamId === team.id}
									<form
										class="team-rename"
										onsubmit={(e) => {
											e.preventDefault();
											commitRename(team.id);
										}}
									>
										<input
											class="input input-sm"
											maxlength="18"
											bind:value={editingTeamName}
											onblur={() => commitRename(team.id)}
										/>
									</form>
								{:else}
									<div class="team-title-row">
										<span class="team-name">{team.name}</span>
										{#if isHost || isMine}
											<button
												type="button"
												class="rename-link"
												onclick={() => startRename(team)}
											>
												rename
											</button>
										{/if}
									</div>
								{/if}

								<div class="team-head-actions">
									{#if !isMine}
										<button
											type="button"
											class="btn-mini"
											onclick={() => onJoinTeam(team.id)}
										>
											Join
										</button>
									{:else}
										<span class="role-tag">Your team</span>
									{/if}
									{#if isHost && teams.length > 2}
										<button
											type="button"
											class="btn-mini btn-mini-danger"
											title="Remove team"
											onclick={() => onRemoveTeam(team.id)}
										>
											<Icon name="x" size={12} />
										</button>
									{/if}
								</div>
							</div>

							{#if team.memberIds.length === 0}
								<p class="team-empty">No players yet</p>
							{:else}
								<ul class="team-members">
									{#each team.memberIds as pid (pid)}
										{@const p = playerById.get(pid)}
										{#if p}
											<li class="team-member">
												<span class="dot" class:offline={!p.connected}></span>
												<span class="member-name">
													{p.name}{p.id === playerId ? ' (you)' : ''}
												</span>
												{#if p.id === hostId}
													<span class="role-tag">Host</span>
												{/if}
											</li>
										{/if}
									{/each}
								</ul>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		{:else}
			<div class="roster-section">
				<h2 class="roster-heading">Who's here</h2>
				<ul class="roster-list">
					{#each players as p (p.id)}
						<li class="roster-row">
							<span class="roster-player">
								<span
									class="dot"
									class:offline={!p.connected}
									title={p.connected ? 'Connected' : 'Disconnected'}
								></span>
								<span class="roster-name">
									{p.name}{p.id === playerId ? ' (you)' : ''}
								</span>
								{#if p.id === hostId}
									<span class="role-tag">Host</span>
								{/if}
							</span>
							<span class="roster-score">{p.score} pts</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		<div class="lobby-actions">
			{#if isHost}
				<button
					class="btn btn-primary btn-full"
					disabled={!canStart}
					onclick={onStart}
				>
					<Icon name="play" size={16} />
					<span>
						Start {format === 'traditional' ? 'Traditional' : format === 'elimination' ? 'Elimination' : 'Speed Race'}
					</span>
				</button>
				{#if !canStart}
					<p class="lobby-hint">
						{#if structure === 'teams'}
							Need at least 2 players across at least 2 teams to start.
						{:else}
							Wait for at least one more person.
						{/if}
					</p>
				{/if}
			{:else}
				<p class="lobby-wait">Waiting on the host to start.</p>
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
		max-width: 720px;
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

	.host-controls {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px;
		border-radius: var(--radius-card);
		border: 1px solid var(--line);
		background: var(--bg);
	}

	.control-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}

	.field {
		display: flex;
		flex-direction: column;
	}

	.lobby-meta {
		margin: 0;
		font-size: 13px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}

	.roster-section,
	.teams-section {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.teams-bar {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	.teams-note {
		margin: 3px 0 0;
		font-size: 12px;
		color: var(--ink-3);
	}

	.teams-tools {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}

	.teams-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}

	.team-card {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px;
		border-radius: var(--radius-card);
		border: 1px solid var(--line);
		background: var(--bg);
	}

	.team-card.mine {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 4%, var(--bg));
	}

	.team-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	.team-title-row {
		display: inline-flex;
		align-items: baseline;
		gap: 8px;
		min-width: 0;
	}

	.team-name {
		font-weight: 600;
		font-size: 15px;
		color: var(--ink);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.rename-link {
		border: 0;
		padding: 0;
		background: transparent;
		font-size: 11px;
		color: var(--ink-3);
		text-decoration: underline;
	}

	.team-rename {
		flex: 1;
	}

	.input-sm {
		height: 30px;
		font-size: 13px;
		padding: 0 8px;
	}

	.team-head-actions {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex-shrink: 0;
	}

	.btn-mini {
		height: 26px;
		padding: 0 10px;
		border-radius: 6px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		font-size: 12px;
		font-weight: 500;
		color: var(--ink);
	}

	.btn-mini:hover {
		background: var(--surface-raised);
	}

	.btn-mini-danger {
		padding: 0 6px;
		color: var(--bad);
	}

	.team-empty {
		margin: 0;
		font-size: 13px;
		color: var(--ink-3);
		font-style: italic;
	}

	.team-members {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.team-member {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
	}

	.member-name {
		color: var(--ink);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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

	@media (max-width: 640px) {
		.control-row,
		.teams-grid {
			grid-template-columns: 1fr;
		}
		.teams-bar {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
