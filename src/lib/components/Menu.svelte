<script lang="ts">
	import type { SavedRoom } from '../net';

	interface Props {
		name: string;
		questionCount: number;
		timePerQuestion: number;
		savedRoom: SavedRoom | null;
		onName: (v: string) => void;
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
		questionCount,
		timePerQuestion,
		savedRoom,
		onName,
		onQuestionCount,
		onTimePerQuestion,
		onSolo,
		onAi,
		onHost,
		onJoin,
		onResume
	}: Props = $props();

	let joinCode = $state('');

	const countOptions = [5, 10, 15];
	const timeOptions = [10, 15, 20, 30];
</script>

<div class="triv-card">
	<label class="triv-label" for="triv-name">Your name</label>
	<input
		id="triv-name"
		class="triv-input"
		type="text"
		maxlength="16"
		placeholder="Player"
		value={name}
		oninput={(e) => onName(e.currentTarget.value)}
	/>

	<div class="triv-row">
		<div>
			<label class="triv-label" for="triv-count">Questions</label>
			<select
				id="triv-count"
				class="triv-input"
				value={questionCount}
				onchange={(e) => onQuestionCount(Number(e.currentTarget.value))}
			>
				{#each countOptions as n (n)}
					<option value={n}>{n}</option>
				{/each}
			</select>
		</div>
		<div>
			<label class="triv-label" for="triv-time">Seconds / question</label>
			<select
				id="triv-time"
				class="triv-input"
				value={timePerQuestion}
				onchange={(e) => onTimePerQuestion(Number(e.currentTarget.value))}
			>
				{#each timeOptions as s (s)}
					<option value={s}>{s}s</option>
				{/each}
			</select>
		</div>
	</div>

	{#if savedRoom}
		<button class="triv-btn triv-btn-primary" onclick={onResume}>
			Resume game — room {savedRoom.roomId}
		</button>
	{/if}

	<button class="triv-btn" onclick={onSolo}>Play solo</button>
	<button class="triv-btn" onclick={onAi}>Play vs CPU</button>

	<div class="triv-row" style="margin-top: 18px">
		<button class="triv-btn triv-btn-primary" onclick={onHost} style="margin-top: 0">Host a room</button>
	</div>

	<label class="triv-label" for="triv-join">Or join with a code</label>
	<div class="triv-row">
		<input
			id="triv-join"
			class="triv-input"
			style="text-transform: uppercase"
			maxlength="8"
			placeholder="TRV42"
			bind:value={joinCode}
			onkeydown={(e) => {
				if (e.key === 'Enter' && joinCode.trim()) onJoin(joinCode.trim());
			}}
		/>
		<button
			class="triv-btn"
			style="flex: 0 0 auto; width: auto; padding: 11px 20px"
			disabled={!joinCode.trim()}
			onclick={() => onJoin(joinCode.trim())}
		>
			Join
		</button>
	</div>
</div>
