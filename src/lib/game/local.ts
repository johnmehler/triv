import { makeChoices, pickPosters, type ChoiceSet, type Poster, type PosterKind } from '../../../shared/posters';
import { pointsForCorrect, type DeckCategory } from '../../../shared/types';

export type LocalMode = 'solo' | 'ai';

export interface LocalSettings {
	questionCount: number;
	timePerQuestionMs: number;
	category?: DeckCategory;
}

export interface LocalReveal {
	title: string;
	year: number | null;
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
	index: number;
	total: number;
	poster: { id: string; src: string; kind: PosterKind } | null;
	choices: string[];
	selected: number | null;
	/** Set once the poster is revealed. */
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

export class LocalGame {
	private posters: Poster[] = [];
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
		index: -1,
		total: 0,
		poster: null,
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
		this.posters = pickPosters(this.settings.questionCount, this.settings.category ?? 'all');
		this.index = -1;
		this.state = {
			...this.state,
			phase: 'question',
			index: -1,
			total: this.posters.length,
			poster: null,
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

	private current(): Poster | null {
		return this.posters[this.index] ?? null;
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

		const poster = this.current();
		if (!poster) {
			this.finish();
			return;
		}

		const now = Date.now();
		const duration = this.settings.timePerQuestionMs;
		this.round = makeChoices(poster);
		this.state.phase = 'question';
		this.state.index = this.index;
		this.state.poster = { id: poster.id, src: poster.src, kind: poster.kind };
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

		const poster = this.current();
		if (!poster) return;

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
		this.state.reveal = {
			title: poster.title,
			year: poster.year,
			myCorrect: this.state.correct,
			myPoints: this.state.points,
			aiCorrect,
			aiPoints
		};

		this.revealId = setTimeout(() => this.next(), REVEAL_MS);
		this.onChange();
	}

	private finish(): void {
		this.state.phase = 'over';
		this.state.poster = null;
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
