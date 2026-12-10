export type QuestionDifficulty = 'standard' | 'hard';

export interface TriviaQuestion {
	id: string;
	category: string;
	question: string;
	choices: [string, string, string, string];
	/** Index into `choices` of the correct answer. */
	answer: number;
	/** Short fun fact shown on reveal. */
	fact?: string;
	difficulty?: QuestionDifficulty;
}

export type MediaKind = 'movie' | 'album';
export type DeckCategory = 'all' | MediaKind | 'trivia';
export type PlayerStructure = 'ffa' | 'teams';
export type CompetitionFormat = 'speed' | 'traditional' | 'elimination';

export interface RoomSettings {
	questionCount: number;
	timePerQuestionMs: number;
	category?: DeckCategory;
	structure?: PlayerStructure;
	format?: CompetitionFormat;
}

export interface RoomPlayerPublic {
	id: string;
	name: string;
	score: number;
	correct: number;
	connected: boolean;
	teamId: string | null;
	lives: number;
	eliminated: boolean;
	eliminatedRound: number | null;
	usedWagers: number[];
}

export interface TeamPublic {
	id: string;
	name: string;
	memberIds: string[];
	score: number;
	correct: number;
	lives: number;
	eliminated: boolean;
	eliminatedRound: number | null;
	usedWagers: number[];
	captainId: string | null;
}

export interface AnswerRecord {
	choice: number | null;
	correct: boolean;
	points: number;
	responseMs: number | null;
	wager?: number | null;
}

export interface RevealResult {
	competitorId: string;
	playerId: string;
	name: string;
	choice: number | null;
	correct: boolean;
	points: number;
	responseMs: number | null;
	wager?: number | null;
	lives?: number;
	lifeDelta?: number;
	eliminatedNow?: boolean;
	isTeam?: boolean;
}

export interface Standing {
	playerId: string;
	name: string;
	score: number;
	correct: number;
	lives?: number;
	eliminated?: boolean;
	eliminatedRound?: number | null;
	isTeam?: boolean;
	memberNames?: string[];
}

export const TRADITIONAL_ROUNDS = 10;
export const TRADITIONAL_MAX_SCORE = 55;
export const ELIMINATION_STARTING_LIVES = 3;
export const WAGER_TIME_MS = 12_000;
export const DAILY_QUESTION_COUNT = 8;
export const DAILY_TIME_PER_QUESTION_MS = 30_000;

/** A snap at the start of the clock. The score then falls in a straight line to 0. */
export const MAX_POINTS = 100;

/** Share of the clock still left, from {@link MAX_POINTS} down to 0. */
export function pointsForCorrect(elapsedMs: number, timeMs: number): number {
	if (timeMs <= 0) return 0;
	const remaining = Math.max(0, Math.min(1, 1 - elapsedMs / timeMs));
	return Math.round(MAX_POINTS * remaining);
}
