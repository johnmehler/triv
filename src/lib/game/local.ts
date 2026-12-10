import { makeChoices, pickPosters, type ChoiceSet, type Poster, type PosterKind } from '../../../shared/posters';
import { pickQuestions } from '../../../shared/questions';
import { pointsForCorrect, type DeckCategory, type TriviaQuestion } from '../../../shared/types';

export type LocalMode = 'solo' | 'ai';

export interface LocalSettings {
	questionCount: number;
	timePerQuestionMs: number;
	category?: DeckCategory;
}

export interface LocalReveal {
	title: string;
	year: number | null;
	fact: string | null;
	myCorrect: boolean;
	myPoints: number;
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
	contentKind: 'poster' | 'trivia';
	index: number;
	total: number;
	poster: { id: string; src: string; kind: PosterKind } | null;
	trivia: { id: string; category: string; question: string; fact?: string | null } | null;
	choices: string[];
	selected: number | null;
	/** Set once the round is revealed. */
	answer: number | null;
	startedTs: number;
	deadlineTs: number;
	timeMs: number;
	locked: boolean;
	correct: boolean;
	points: number;
	rivalNote: string | null;
	reveal: LocalReveal | null;
	playerScore: number;
	aiScore: number;
	playerCorrect: number;
	aiCorrect: number;
	standings: LocalStanding[] | null;
}

const REVEAL_MS = 5_000;
const AI_HIT_CHANCE = 0.72;

interface AiPlan {
	willHit: boolean;
	respondAt: number;
}

function shuffleQuestionChoices(q: TriviaQuestion): ChoiceSet {
	const indexed = q.choices.map((text, idx) => ({ text, isAnswer: idx === q.answer }));
	for (let i = indexed.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[indexed[i], indexed[j]] = [indexed[j], indexed[i]];
	}
	return {
		choices: indexed.map((m) => m.text) as ChoiceSet['choices'],
		answer: indexed.findIndex((m) => m.isAnswer)
	};
}

export class LocalGame {
	private posters: Poster[] = [];
	private questions: TriviaQuestion[] = [];
	private contentKind: 'poster' | 'trivia' = 'poster';
	private index = -1;
	private mode: LocalMode;
	private settings: LocalSettings;
	private onChange: () => void;
	private timeoutId: ReturnType<typeof setTimeout> | null = null;
	private revealId: ReturnType<typeof setTimeout> | null = null;
	private aiTimer: ReturnType<typeof setTimeout> | null = null;
	private aiPlan: AiPlan | null = null;
	private round: ChoiceSet | null = null;
	private answered = false;

	state: LocalSnapshot = {
		phase: 'question',
		contentKind: 'poster',
		index: -1,
		total: 0,
		poster: null,
		trivia: null,
		choices: [],
		selected: null,
		answer: null,
		startedTs: 0,
		deadlineTs: 0,
		timeMs: 0,
		locked: false,
		correct: false,
		points: 0,
		rivalNote: null,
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
		const isTrivia = this.settings.category === 'trivia';
		this.contentKind = isTrivia ? 'trivia' : 'poster';
		if (isTrivia) {
			this.questions = pickQuestions(this.settings.questionCount);
			this.posters = [];
		} else {
			this.posters = pickPosters(this.settings.questionCount, this.settings.category ?? 'all');
			this.questions = [];
		}
		this.index = -1;
		this.state = {
			...this.state,
			phase: 'question',
			contentKind: this.contentKind,
			index: -1,
			total: isTrivia ? this.questions.length : this.posters.length,
			poster: null,
			trivia: null,
			choices: [],
			selected: null,
			answer: null,
			locked: false,
			correct: false,
			points: 0,
			rivalNote: null,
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
		this.clearTimers();
	}

	choose(choice: number): void {
		if (this.state.phase !== 'question' || this.answered) return;
		const set = this.round;
		if (!set || !Number.isInteger(choice) || choice < 0 || choice >= set.choices.length) return;
		this.state.selected = choice;
		if (choice === set.answer) this.lockPlayer(Date.now());
		else this.miss();
		this.revealNow();
	}

	private clearTimers(): void {
		if (this.timeoutId) clearTimeout(this.timeoutId);
		if (this.revealId) clearTimeout(this.revealId);
		if (this.aiTimer) clearTimeout(this.aiTimer);
		this.timeoutId = null;
		this.revealId = null;
		this.aiTimer = null;
	}

	private next(): void {
		this.index += 1;
		this.clearTimers();
		this.answered = false;

		const total = this.contentKind === 'trivia' ? this.questions.length : this.posters.length;
		if (this.index >= total) {
			this.finish();
			return;
		}

		const now = Date.now();
		const duration = this.settings.timePerQuestionMs;

		if (this.contentKind === 'trivia') {
			const q = this.questions[this.index];
			this.round = shuffleQuestionChoices(q);
			this.state.poster = null;
			this.state.trivia = { id: q.id, category: q.category, question: q.question, fact: null };
		} else {
			const poster = this.posters[this.index];
			this.round = makeChoices(poster);
			this.state.poster = { id: poster.id, src: poster.src, kind: poster.kind };
			this.state.trivia = null;
		}

		this.state.phase = 'question';
		this.state.index = this.index;
		this.state.choices = [...this.round.choices];
		this.state.selected = null;
		this.state.answer = null;
		this.state.startedTs = now;
		this.state.deadlineTs = now + duration;
		this.state.timeMs = duration;
		this.state.locked = false;
		this.state.correct = false;
		this.state.points = 0;
		this.state.rivalNote = null;
		this.state.reveal = null;
		this.aiPlan = this.mode === 'ai' ? this.planAi(now, duration) : null;
		this.armAi();

		this.timeoutId = setTimeout(() => this.revealNow(), duration);
		this.onChange();
	}

	private planAi(now: number, duration: number): AiPlan {
		const spot = 0.42 + Math.random() * 0.45;
		return {
			willHit: Math.random() < AI_HIT_CHANCE,
			respondAt: now + duration * spot
		};
	}

	private armAi(): void {
		const plan = this.aiPlan;
		if (!plan?.willHit) return;
		const delay = Math.max(0, plan.respondAt - Date.now());
		this.aiTimer = setTimeout(() => {
			if (this.state.phase !== 'question') return;
			this.state.rivalNote = 'The computer has it.';
			this.onChange();
		}, delay);
	}

	private lockPlayer(now: number): void {
		if (this.answered) return;
		const elapsed = Math.max(0, Math.min(now - this.state.startedTs, this.settings.timePerQuestionMs));
		const points = pointsForCorrect(elapsed, this.settings.timePerQuestionMs);
		this.answered = true;
		this.state.locked = true;
		this.state.correct = true;
		this.state.points = points;
		this.state.playerScore += points;
		this.state.playerCorrect += 1;
	}

	private miss(): void {
		if (this.answered) return;
		this.answered = true;
		this.state.locked = true;
		this.state.correct = false;
		this.state.points = 0;
	}

	private revealNow(): void {
		if (this.state.phase !== 'question') return;
		if (this.timeoutId) clearTimeout(this.timeoutId);
		if (this.aiTimer) clearTimeout(this.aiTimer);

		const now = Date.now();
		let aiCorrect: boolean | null = null;
		let aiPoints: number | null = null;
		if (this.mode === 'ai' && this.aiPlan?.willHit && this.aiPlan.respondAt <= now) {
			const elapsed = Math.max(
				0,
				Math.min(this.aiPlan.respondAt - this.state.startedTs, this.settings.timePerQuestionMs)
			);
			aiCorrect = true;
			aiPoints = pointsForCorrect(elapsed, this.settings.timePerQuestionMs);
			this.state.aiScore += aiPoints;
			this.state.aiCorrect += 1;
		} else if (this.mode === 'ai') {
			aiCorrect = false;
			aiPoints = 0;
		}

		this.state.phase = 'reveal';
		this.state.answer = this.round?.answer ?? null;

		if (this.contentKind === 'trivia') {
			const q = this.questions[this.index];
			const ansText = this.round?.choices[this.round.answer] ?? '';
			if (this.state.trivia) {
				this.state.trivia = { ...this.state.trivia, fact: q.fact ?? null };
			}
			this.state.reveal = {
				title: ansText,
				year: null,
				fact: q.fact ?? null,
				myCorrect: this.state.correct,
				myPoints: this.state.points,
				aiCorrect,
				aiPoints
			};
		} else {
			const poster = this.posters[this.index];
			this.state.reveal = {
				title: poster.title,
				year: poster.year,
				fact: null,
				myCorrect: this.state.correct,
				myPoints: this.state.points,
				aiCorrect,
				aiPoints
			};
		}

		this.revealId = setTimeout(() => this.next(), REVEAL_MS);
		this.onChange();
	}

	private finish(): void {
		this.state.phase = 'over';
		this.state.poster = null;
		this.state.trivia = null;
		this.state.reveal = null;

		const standings: LocalStanding[] = [
			{ name: 'You', score: this.state.playerScore, correct: this.state.playerCorrect, you: true }
		];
		if (this.mode === 'ai') {
			standings.push({
				name: 'Computer',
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
