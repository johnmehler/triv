const PLAYER_ID_COOKIE = 'triv_anon_id';
const SESSION_ID_KEY = 'triv_metrics_session_id';

export type GameMode = 'solo' | 'ai' | 'online' | 'daily' | 'traditional' | 'elimination';

interface RunStartParams {
	gameMode: GameMode;
	questionCount: number;
	timePerQuestionMs: number;
}

interface RunEndParams {
	playerScore: number;
	opponentScore: number | null;
	correctCount: number;
	durationSeconds: number;
	playerWon: boolean | null;
	winner: 'player' | 'opponent' | 'tie' | null;
}

class TrivMetrics {
	private playerId: string | null = null;
	private sessionId: string | null = null;
	private activeRunId: string | null = null;
	private lifecycleBound = false;

	initLifecycle(): () => void {
		if (typeof window === 'undefined' || this.lifecycleBound) {
			return () => {};
		}
		this.lifecycleBound = true;

		const sessionId = this.getOrCreateSessionId();
		const playerId = this.getOrCreatePlayerId();
		this.post('session_start', {
			sessionId,
			playerId,
			isMobile: this.isMobile(),
			referrer: document.referrer || null
		});

		const onPageHide = () => {
			this.sendBeacon('session_end', {
				sessionId: this.getOrCreateSessionId(),
				playerId: this.getOrCreatePlayerId(),
				runId: this.activeRunId ?? undefined
			});
		};

		window.addEventListener('pagehide', onPageHide);
		return () => {
			window.removeEventListener('pagehide', onPageHide);
			this.lifecycleBound = false;
		};
	}

	startRun(params: RunStartParams): void {
		try {
			if (typeof window === 'undefined') return;
			const runId = this.uuid();
			this.activeRunId = runId;
			this.post('run_start', {
				runId,
				sessionId: this.getOrCreateSessionId(),
				playerId: this.getOrCreatePlayerId(),
				isMobile: this.isMobile(),
				referrer: document.referrer || null,
				...params
			});
		} catch {
			// Ignore
		}
	}

	endRun(params: RunEndParams): void {
		try {
			if (typeof window === 'undefined' || !this.activeRunId) return;
			const runId = this.activeRunId;
			this.activeRunId = null;
			this.post('run_end', {
				runId,
				sessionId: this.getOrCreateSessionId(),
				playerId: this.getOrCreatePlayerId(),
				...params
			});
		} catch {
			// Ignore
		}
	}

	private isMobile(): boolean {
		return (
			/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
			window.innerWidth < 768
		);
	}

	private post(op: string, payload: Record<string, unknown>): void {
		if (typeof fetch !== 'function') return;
		fetch('/api/metrics', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ op, ...payload }),
			keepalive: true
		}).catch(() => {});
	}

	private sendBeacon(op: string, payload: Record<string, unknown>): void {
		try {
			const body = JSON.stringify({ op, ...payload });
			if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
				const blob = new Blob([body], { type: 'application/json' });
				if (navigator.sendBeacon('/api/metrics', blob)) return;
			}
			this.post(op, payload);
		} catch {
			// Ignore
		}
	}

	private getOrCreateSessionId(): string {
		if (this.sessionId) return this.sessionId;
		const existing = window.sessionStorage?.getItem(SESSION_ID_KEY);
		if (existing) {
			this.sessionId = existing;
			return existing;
		}
		const created = this.uuid();
		this.sessionId = created;
		try {
			window.sessionStorage?.setItem(SESSION_ID_KEY, created);
		} catch {
			// Ignore
		}
		return created;
	}

	private getOrCreatePlayerId(): string {
		if (this.playerId) return this.playerId;
		const match = document.cookie.match(new RegExp(`(?:^|; )${PLAYER_ID_COOKIE}=([^;]+)`));
		if (match?.[1]) {
			this.playerId = decodeURIComponent(match[1]);
			return this.playerId;
		}
		const created = this.uuid();
		this.playerId = created;
		try {
			document.cookie = `${PLAYER_ID_COOKIE}=${encodeURIComponent(created)}; Max-Age=31536000; Path=/; SameSite=Lax`;
		} catch {
			// Ignore
		}
		return created;
	}

	private uuid(): string {
		if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
			return crypto.randomUUID();
		}
		return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
			const r = (Math.random() * 16) | 0;
			const v = c === 'x' ? r : (r & 0x3) | 0x8;
			return v.toString(16);
		});
	}
}

export const metrics = new TrivMetrics();
