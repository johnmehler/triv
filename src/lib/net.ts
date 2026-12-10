import type { RoomSettings } from '../../shared/types';

export interface RoomPlayerInfo {
	id: string;
	name: string;
	score: number;
	correct: number;
	connected: boolean;
}

export interface ServerMessage {
	type: string;
	[key: string]: unknown;
}

const STORAGE_KEY = 'triv_room';

export interface SavedRoom {
	roomId: string;
	token: string;
	playerId: string;
	name: string;
}

export function loadSavedRoom(): SavedRoom | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as SavedRoom;
		if (parsed?.roomId && parsed?.token) return parsed;
	} catch {
		// Ignore
	}
	return null;
}

export function saveRoom(room: SavedRoom): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(room));
	} catch {
		// Ignore
	}
}

export function clearSavedRoom(): void {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		// Ignore
	}
}

const WORKER_HOST = 'triv.johnmehler.io';

function isSameOriginWorker(): boolean {
	const host = window.location.hostname;
	return (
		host === 'localhost' ||
		host === '127.0.0.1' ||
		host === 'triv.johnmehler.io' ||
		host.endsWith('.workers.dev')
	);
}

function apiUrl(path: string): string {
	const base = import.meta.env.VITE_API_URL;
	if (base) return `${base}${path}`;
	return isSameOriginWorker() ? path : `https://${WORKER_HOST}${path}`;
}

function wsUrl(): string {
	const envUrl = import.meta.env.VITE_WS_URL;
	if (envUrl) return envUrl;
	if (isSameOriginWorker()) {
		const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
		return `${proto}//${window.location.host}/ws`;
	}
	return `wss://${WORKER_HOST}/ws`;
}

/**
 * Thin wrapper around the room WebSocket protocol served by the Worker.
 * Resolves once the server assigns us a player slot (room_joined / room_sync).
 */
export class RoomClient {
	ws: WebSocket | null = null;
	playerId: string | null = null;
	token: string | null = null;
	roomId: string | null = null;
	onMessage: ((msg: ServerMessage) => void) | null = null;
	onClose: (() => void) | null = null;

	static async createRoom(settings: RoomSettings): Promise<string> {
		const res = await fetch(apiUrl('/api/rooms'), {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ settings })
		});
		if (!res.ok) {
			const body = (await res.json().catch(() => ({}))) as { error?: string };
			throw new Error(body.error || `Failed to create room (${res.status})`);
		}
		const data = (await res.json()) as { roomId: string };
		return data.roomId;
	}

	connect(
		roomId: string,
		opts: { token?: string | null; name?: string | null } = {}
	): Promise<ServerMessage> {
		return new Promise((resolve, reject) => {
			const params = new URLSearchParams({ roomId });
			if (opts.token) params.set('token', opts.token);
			if (opts.name) params.set('name', opts.name);

			const ws = new WebSocket(`${wsUrl()}?${params.toString()}`);
			this.ws = ws;
			this.roomId = roomId.toUpperCase();

			const timer = setTimeout(() => {
				ws.close();
				reject(new Error('Connection timed out.'));
			}, 10_000);

			ws.onopen = () => {};

			ws.onmessage = (event) => {
				let msg: ServerMessage;
				try {
					msg = JSON.parse(event.data as string) as ServerMessage;
				} catch {
					return;
				}

				if (
					msg.type === 'room_joined' ||
					msg.type === 'room_sync' ||
					(msg.type === 'error' && this.playerId === null)
				) {
					clearTimeout(timer);
					if (msg.type === 'error') {
						reject(new Error(String(msg.message || 'Could not join room.')));
						return;
					}
					this.playerId = String(msg.playerId);
					this.token = String(msg.token);
					resolve(msg);
				}

				this.onMessage?.(msg);
			};

			ws.onclose = () => {
				clearTimeout(timer);
				this.onClose?.();
			};

			ws.onerror = () => {
				clearTimeout(timer);
				reject(new Error('WebSocket connection failed.'));
			};
		});
	}

	send(payload: Record<string, unknown>): void {
		if (this.ws?.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify(payload));
		}
	}

	close(): void {
		try {
			this.ws?.close();
		} catch {
			// Ignore
		}
		this.ws = null;
	}
}
