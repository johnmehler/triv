import { POSTER_DATA, type Poster, type PosterKind } from './poster-data.ts';
import type { DeckCategory } from './types.ts';

export type { Poster, PosterKind };
export const POSTERS: readonly Poster[] = POSTER_DATA;
export const POSTER_COUNT = POSTERS.length;

function shuffle<T>(arr: readonly T[]): T[] {
	const out = [...arr];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Distinct posters for one race. */
export function pickPosters(count: number, category: DeckCategory = 'all'): Poster[] {
	const pool = category === 'all' ? POSTERS : POSTERS.filter((p) => p.kind === category);
	return shuffle(pool).slice(0, Math.min(count, pool.length));
}

export interface ChoiceSet {
	choices: [string, string, string, string];
	/** Index of the poster's title inside `choices`. */
	answer: number;
}

/** Four titles. The other three prefer items of the same kind from about the same stretch of years. */
export function makeChoices(poster: Poster, bank: readonly Poster[] = POSTERS): ChoiceSet {
	const others = bank.filter(
		(item) => item.kind === poster.kind && item.id !== poster.id && item.title !== poster.title
	);
	const year = poster.year;
	const near =
		year == null
			? []
			: others.filter((item) => item.year != null && Math.abs(item.year - year) <= 8);
	const nearIds = new Set(near.map((item) => item.id));
	const far = others.filter((item) => !nearIds.has(item.id));
	const decoys: string[] = [];
	const seen = new Set<string>([poster.title]);
	for (const item of [...shuffle(near), ...shuffle(far)]) {
		if (seen.has(item.title)) continue;
		seen.add(item.title);
		decoys.push(item.title);
		if (decoys.length === 3) break;
	}
	while (decoys.length < 3) decoys.push(`Option ${decoys.length + 1}`);

	const labeled = shuffle([
		{ title: poster.title, correct: true },
		...decoys.map((title) => ({ title, correct: false }))
	]);
	return {
		choices: labeled.map((item) => item.title) as ChoiceSet['choices'],
		answer: labeled.findIndex((item) => item.correct)
	};
}
