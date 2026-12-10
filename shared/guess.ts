export interface TitleSource {
	title: string;
	aliases?: readonly string[];
}

const ARTICLES = new Set(['the', 'a', 'an']);

/** Lowercase, strip accents and punctuation, drop leading articles. */
export function normalizeTitle(raw: string): string {
	const folded = raw
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/&/g, ' and ')
		.replace(/['’]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
	return folded
		.split(/\s+/)
		.filter((word) => word && !ARTICLES.has(word))
		.join(' ');
}

export function levenshtein(a: string, b: string): number {
	if (a === b) return 0;
	if (a.length === 0) return b.length;
	if (b.length === 0) return a.length;

	let prev = new Array<number>(b.length + 1);
	let next = new Array<number>(b.length + 1);
	for (let j = 0; j <= b.length; j++) prev[j] = j;

	for (let i = 1; i <= a.length; i++) {
		next[0] = i;
		const ac = a.charCodeAt(i - 1);
		for (let j = 1; j <= b.length; j++) {
			const cost = ac === b.charCodeAt(j - 1) ? 0 : 1;
			next[j] = Math.min(next[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
		}
		[prev, next] = [next, prev];
	}
	return prev[b.length];
}

/**
 * True when the guess is the title or a listed alias, aside from case,
 * punctuation, articles, and a typo or two.
 */
export function matchesTitle(guess: string, source: TitleSource): boolean {
	const g = normalizeTitle(guess);
	if (g.length < 2) return false;

	const targets = [source.title, ...(source.aliases ?? [])]
		.map((title) => normalizeTitle(title))
		.filter((title) => title.length > 0);

	return targets.some((title) => {
		if (g === title) return true;
		const limit = title.length <= 8 ? 1 : 2;
		if (Math.abs(g.length - title.length) > limit) return false;
		return levenshtein(g, title) <= limit;
	});
}
