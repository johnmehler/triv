import { pickQuestions } from '../../../shared/questions';
import { pointsForCorrect } from '../../../shared/types';
import type { TriviaQuestion } from '../../../shared/types';

export type LocalMode = 'solo' | 'ai';

export interface LocalSettings {
	questionCount: number;
	timePerQuestionMs: number;
}

export interface LocalReveal {
	correctIndex: number;
	fact: string | null;
	myChoice: number;
	myCorrect: boolean;
	myPoints: number;
	aiChoice: number | null;
	aiCorrect: boolean | null;
	aiPoints: number | null;
}

export interface LocalStanding {
	name: string;
	score: number;
	correct: number;
	you: boolean;
}

export interface LocalSnapshot {
	phase: 'question' | 'reveal' | 'over';
	index: number;
	total: number;
	question: {
		category: string;
		question: string;
		choices: readonly string[];
	} | null;
	/** Date.now() timestamp when the current question times out. */
	deadlineTs: number;
	timeMs: number;
	selected: number | null;
	reveal: LocalReveal | null;
	playerScore: number;
	aiScore: number;
	playerCorrect: number;
	aiCorrect: number;
	standings: LocalStanding[] | null;
}

const REVEAL_MS = 3_500;
const AI_CORRECT_CHANCE = 0.62;

interface AiPlan {
	choice: number | null;
	respondAt: number;
}

export class LocalGame {
	private questions: TriviaQuestion[] = [];
	private index = -1;
	private mode: LocalMode;
	private settings: LocalSettings;
	private onChange: () => void;
	private timeoutId: ReturnType<typeof setTimeout> | null = null;
	private revealId: ReturnType<typeof setTimeout> | null = null;
	private aiPlan: AiPlan | null = null;

	state: LocalSnapshot = {
		phase: 'question',
		index: -1,
		total: 0,
		question: null,
		deadlineTs: 0,
		timeMs: 0,
		selected: null,
		reveal: null,
		playerScore: 0,
		aiScore: 0,
		playerCorrect: 0,
		aiCorrect: 0,
		standings: null
	};

	constructor(mode: LocalMode, settings: LocalSettings, onChange: () => void) {
		this.mode = mode;
		this.settings = settings;
		this.onChange = onChange;
	}

	start(): void {
		this.questions = pickQuestions(this.settings.questionCount);
		this.index = -1;
		this.state = {
			...this.state,
			phase: 'question',
			index: -1,
			total: this.questions.length,
			question: null,
			selected: null,
			reveal: null,
			playerScore: 0,
			aiScore: 0,
			playerCorrect: 0,
			aiCorrect: 0,
			standings: null
		};
		this.next();
	}

	destroy(): void {
		if (this.timeoutId) clearTimeout(this.timeoutId);
		if (this.revealId) clearTimeout(this.revealId);
	}

	answer(choice: number): void {
		if (this.state.phase !== 'question' || this.state.selected !== null) return;
		this.state.selected = choice;
		this.reveal();
	}

	private current(): TriviaQuestion | null {
		return this.questions[this.index] ?? null;
	}

	private next(): void {
		this.index += 1;
		if (this.timeoutId) clearTimeout(this.timeoutId);
		if (this.revealId) clearTimeout(this.revealId);

		const q = this.current();
		if (!q) {
			this.finish();
			return;
		}

		const now = Date.now();
		this.state.phase = 'question';
		this.state.index = this.index;
		this.state.question = {
			category: q.category,
			question: q.question,
			choices: q.choices
		};
		this.state.deadlineTs = now + this.settings.timePerQuestionMs;
		this.state.timeMs = this.settings.timePerQuestionMs;
		this.state.selected = null;
		this.state.reveal = null;
		this.aiPlan = this.mode === 'ai' ? this.planAiAnswer(q, now) : null;

		this.timeoutId = setTimeout(() => this.reveal(), this.settings.timePerQuestionMs);
		this.onChange();
	}

	private planAiAnswer(q: TriviaQuestion, now: number): AiPlan {
		const delay = this.settings.timePerQuestionMs * (0.25 + Math.random() * 0.55);
		const respondAt = now + delay;
		if (delay >= this.settings.timePerQuestionMs * 0.95) {
			return { choice: null, respondAt };
		}
		if (Math.random() < AI_CORRECT_CHANCE) {
			return { choice: q.answer, respondAt };
		}
		const wrong = [0, 1, 2, 3].filter((i) => i !== q.answer);
		return { choice: wrong[Math.floor(Math.random() * wrong.length)], respondAt };
	}

	private reveal(): void {
		if (this.state.phase !== 'question') return;
		if (this.timeoutId) clearTimeout(this.timeoutId);

		const q = this.current();
		if (!q) return;

		const now = Date.now();
		const myChoice = this.state.selected;
		const myCorrect = myChoice === q.answer;
		const myElapsed = myChoice === null ? null : Math.min(now - (this.state.deadlineTs - this.settings.timePerQuestionMs), this.settings.timePerQuestionMs);
		const myPoints = myCorrect && myElapsed !== null ? pointsForCorrect(myElapsed, this.settings.timePerQuestionMs) : 0;

		let aiChoice: number | null = null;
		let aiCorrect: boolean | null = null;
		let aiPoints: number | null = null;

		if (this.mode === 'ai' && this.aiPlan) {
			const plan = this.aiPlan;
			if (plan.choice !== null && plan.respondAt <= this.state.deadlineTs) {
				aiChoice = plan.choice;
				aiCorrect = plan.choice === q.answer;
				aiPoints = aiCorrect
					? pointsForCorrect(plan.respondAt - (this.state.deadlineTs - this.settings.timePerQuestionMs), this.settings.timePerQuestionMs)
					: 0;
			}
		}

		this.state.playerScore += myPoints;
		if (myCorrect) this.state.playerCorrect += 1;
		if (aiPoints !== null) {
			this.state.aiScore += aiPoints;
			if (aiCorrect) this.state.aiCorrect += 1;
		}

		this.state.phase = 'reveal';
		this.state.reveal = {
			correctIndex: q.answer,
			fact: q.fact ?? null,
			myChoice: myChoice ?? -1,
			myCorrect,
			myPoints,
			aiChoice,
			aiCorrect,
			aiPoints
		};

		this.revealId = setTimeout(() => this.next(), REVEAL_MS);
		this.onChange();
	}

	private finish(): void {
		this.state.phase = 'over';
		this.state.question = null;
		this.state.reveal = null;

		const standings: LocalStanding[] = [
			{ name: 'You', score: this.state.playerScore, correct: this.state.playerCorrect, you: true }
		];
		if (this.mode === 'ai') {
			standings.push({
				name: 'CPU',
				score: this.state.aiScore,
				correct: this.state.aiCorrect,
				you: false
			});
		}
		standings.sort((a, b) => b.score - a.score || b.correct - a.correct);
		this.state.standings = standings;
		this.onChange();
	}
}
