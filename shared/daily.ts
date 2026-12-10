import { DAILY_QUESTION_COUNT } from './types';

export type DailyOutcome = 'correct' | 'wrong' | 'timeout';

export interface DailyRecord {
	dateKey: string;
	completed: boolean;
	currentIndex: number;
	outcomes: DailyOutcome[];
	choices: (number | null)[];
	startedAt: number;
	completedAt: number | null;
}

const EPOCH_MS = Date.UTC(2026, 11, 1); // 2026-12-01

export function getDailyDateKey(now = new Date()): string {
	return now.toISOString().slice(0, 10);
}

export function getDailyChallengeNumber(dateKey: string): number {
	const [y, m, d] = dateKey.split('-').map(Number);
	if (!y || !m || !d) return 1;
	const dayMs = Date.UTC(y, m - 1, d);
	return Math.max(1, Math.floor((dayMs - EPOCH_MS) / 86_400_000) + 1);
}

export function msUntilNextDaily(now = new Date()): number {
	const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
	return Math.max(0, tomorrow - now.getTime());
}

export function buildDailyShareText(record: DailyRecord): string {
	const num = getDailyChallengeNumber(record.dateKey);
	const total = record.outcomes.length || DAILY_QUESTION_COUNT;
	const score = record.outcomes.filter((o) => o === 'correct').length;
	const grid = record.outcomes
		.map((o) => (o === 'correct' ? '🟩' : o === 'wrong' ? '🟥' : '⬛'))
		.join('');
	return [
		`triv Daily #${num} · ${record.dateKey}`,
		`Score: ${score}/${total}`,
		'',
		grid,
		'https://triv.johnmehler.io'
	].join('\n');
}
