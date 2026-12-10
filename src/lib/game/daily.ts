import {
	getDailyDateKey,
	type DailyOutcome,
	type DailyRecord
} from '../../../shared/daily';
import { pickDailyQuestions } from '../../../shared/questions';
import {
	DAILY_QUESTION_COUNT,
	DAILY_TIME_PER_QUESTION_MS,
	type TriviaQuestion
} from '../../../shared/types';

const DAILY_STORAGE_KEY = 'triv_daily_v1';

export function loadDailyStore(): Record<string, DailyRecord> {
	try {
		if (typeof localStorage === 'undefined') return {};
		const raw = localStorage.getItem(DAILY_STORAGE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw) as Record<string, DailyRecord>;
		return parsed && typeof parsed === 'object' ? parsed : {};
	} catch {
		return {};
	}
}

export function loadDailyRecord(dateKey = getDailyDateKey()): DailyRecord | null {
	return loadDailyStore()[dateKey] ?? null;
}

export function saveDailyRecord(record: DailyRecord): void {
	try {
		if (typeof localStorage === 'undefined') return;
		const store = loadDailyStore();
		store[record.dateKey] = record;
		const keys = Object.keys(store).sort();
		while (keys.length > 30) {
			const oldest = keys.shift();
			if (oldest) delete store[oldest];
		}
		localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(store));
	} catch {
		// Ignore
	}
}

export interface DailySnapshot {
	dateKey: string;
	phase: 'question' | 'reveal' | 'over';
	index: number;
	total: number;
	question: TriviaQuestion | null;
	selected: number | null;
	answer: number | null;
	outcome: DailyOutcome | null;
	deadlineTs: number;
	timeMs: number;
	record: DailyRecord;
}

const REVEAL_MS = 3_500;

export class DailyGame {
	readonly dateKey: string;
	readonly questions: TriviaQuestion[];
	private onChange: () => void;
	private timeoutId: ReturnType<typeof setTimeout> | null = null;
	private revealId: ReturnType<typeof setTimeout> | null = null;
	private record: DailyRecord;

	state: DailySnapshot;

	constructor(onChange: () => void, dateKey = getDailyDateKey()) {
		this.dateKey = dateKey;
		this.questions = pickDailyQuestions(dateKey, DAILY_QUESTION_COUNT);
		this.onChange = onChange;

		const existing = loadDailyRecord(dateKey);
		if (existing) {
			this.record = existing;
		} else {
			this.record = {
				dateKey,
				completed: false,
				currentIndex: 0,
				outcomes: [],
				choices: [],
				startedAt: Date.now(),
				completedAt: null
			};
			saveDailyRecord(this.record);
		}

		this.state = {
			dateKey,
			phase: this.record.completed ? 'over' : 'question',
			index: this.record.outcomes.length,
			total: this.questions.length,
			question: null,
			selected: null,
			answer: null,
			outcome: null,
			deadlineTs: 0,
			timeMs: DAILY_TIME_PER_QUESTION_MS,
			record: { ...this.record }
		};
	}

	startOrResume(): void {
		if (this.record.completed || this.record.outcomes.length >= this.questions.length) {
			this.record.completed = true;
			if (!this.record.completedAt) this.record.completedAt = Date.now();
			saveDailyRecord(this.record);
			this.state = {
				...this.state,
				phase: 'over',
				question: null,
				record: { ...this.record }
			};
			this.onChange();
			return;
		}
		this.loadRound(this.record.outcomes.length);
	}

	choose(choice: number): void {
		if (this.state.phase !== 'question' || this.state.selected !== null) return;
		const q = this.questions[this.state.index];
		if (!q || !Number.isInteger(choice) || choice < 0 || choice >= q.choices.length) return;
		this.finalizeRound(choice);
	}

	advanceNow(): void {
		if (this.state.phase !== 'reveal') return;
		if (this.revealId) clearTimeout(this.revealId);
		this.revealId = null;
		const nextIdx = this.record.outcomes.length;
		if (nextIdx >= this.questions.length) {
			this.finish();
		} else {
			this.loadRound(nextIdx);
		}
	}

	destroy(): void {
		if (this.timeoutId) clearTimeout(this.timeoutId);
		if (this.revealId) clearTimeout(this.revealId);
		this.timeoutId = null;
		this.revealId = null;
	}

	private loadRound(idx: number): void {
		this.destroy();
		const q = this.questions[idx];
		if (!q) {
			this.finish();
			return;
		}
		const now = Date.now();
		this.record.currentIndex = idx;
		saveDailyRecord(this.record);

		this.state = {
			...this.state,
			phase: 'question',
			index: idx,
			question: q,
			selected: null,
			answer: null,
			outcome: null,
			deadlineTs: now + DAILY_TIME_PER_QUESTION_MS,
			timeMs: DAILY_TIME_PER_QUESTION_MS,
			record: { ...this.record }
		};
		this.timeoutId = setTimeout(() => this.finalizeRound(null), DAILY_TIME_PER_QUESTION_MS);
		this.onChange();
	}

	private finalizeRound(choice: number | null): void {
		if (this.state.phase !== 'question') return;
		if (this.timeoutId) clearTimeout(this.timeoutId);
		this.timeoutId = null;

		const q = this.questions[this.state.index];
		if (!q) return;

		const outcome: DailyOutcome =
			choice === null ? 'timeout' : choice === q.answer ? 'correct' : 'wrong';

		this.record.outcomes = [...this.record.outcomes, outcome];
		this.record.choices = [...this.record.choices, choice];
		this.record.currentIndex = this.record.outcomes.length;
		if (this.record.outcomes.length >= this.questions.length) {
			this.record.completed = true;
			this.record.completedAt = Date.now();
		}
		saveDailyRecord(this.record);

		this.state = {
			...this.state,
			phase: 'reveal',
			selected: choice,
			answer: q.answer,
			outcome,
			record: { ...this.record }
		};
		this.onChange();

		this.revealId = setTimeout(() => {
			if (this.record.completed) this.finish();
			else this.loadRound(this.record.outcomes.length);
		}, REVEAL_MS);
	}

	private finish(): void {
		this.destroy();
		this.record.completed = true;
		if (!this.record.completedAt) this.record.completedAt = Date.now();
		saveDailyRecord(this.record);
		this.state = {
			...this.state,
			phase: 'over',
			question: null,
			record: { ...this.record }
		};
		this.onChange();
	}
}
