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

export interface RoomSettings {
	questionCount: number;
	timePerQuestionMs: number;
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

export const BASE_POINTS = 100;
export const SPEED_POINTS = 100;

/** Points for a correct answer: 100 base + up to 100 speed bonus. */
export function pointsForCorrect(elapsedMs: number, timeMs: number): number {
	const remaining = Math.max(0, Math.min(1, 1 - elapsedMs / timeMs));
	return BASE_POINTS + Math.round(SPEED_POINTS * remaining);
}
