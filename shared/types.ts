export interface TriviaQuestion {
	id: string;
	category: string;
	question: string;
	choices: [string, string, string, string];
	/** Index into `choices` of the correct answer. */
	answer: number;
	/** Short fun fact shown on reveal. */
	fact?: string;
}

export type MediaKind = 'movie' | 'album';
export type DeckCategory = 'all' | MediaKind;

export interface RoomSettings {
	questionCount: number;
	timePerQuestionMs: number;
	category?: DeckCategory;
}

export interface RoomPlayerPublic {
	id: string;
	name: string;
	score: number;
	connected: boolean;
}

export interface AnswerRecord {
	choice: number | null;
	correct: boolean;
	points: number;
	responseMs: number | null;
}

export interface RevealResult {
	playerId: string;
	name: string;
	choice: number | null;
	correct: boolean;
	points: number;
	responseMs: number | null;
}

export interface Standing {
	playerId: string;
	name: string;
	score: number;
	correct: number;
}

/** A snap at the start of the clock. The score then falls in a straight line to 0. */
export const MAX_POINTS = 100;

/** Share of the clock still left, from {@link MAX_POINTS} down to 0. */
export function pointsForCorrect(elapsedMs: number, timeMs: number): number {
	if (timeMs <= 0) return 0;
	const remaining = Math.max(0, Math.min(1, 1 - elapsedMs / timeMs));
	return Math.round(MAX_POINTS * remaining);
}
