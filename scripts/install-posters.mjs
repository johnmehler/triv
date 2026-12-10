// Install the race library into static/posters and shared/poster-data.ts.
// Image files sitting in posters/ are the library. Titles come from
// posters/manifest.json when that exists, otherwise from the filename
// matched against the list in scripts/download-posters.mjs.
// If posters/ has no images yet, posters/inbox/catalog.json is the fallback.

import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inbox = path.join(root, 'posters', 'inbox');
const catalogPath = path.join(inbox, 'catalog.json');
const staticDir = path.join(root, 'static', 'posters');
const outTs = path.join(root, 'shared', 'poster-data.ts');

const ID_RE = /^[a-z0-9-]{1,40}$/;
const EXT_RE = /\.(svg|png|jpe?g|webp|gif)$/i;

const SAMPLES = [
	{
		id: 'p01',
		title: 'Glass Tide',
		year: 2014,
		aliases: [],
		art: 'tide'
	},
	{
		id: 'p02',
		title: 'Marigold Mile',
		year: 1998,
		aliases: [],
		art: 'mile'
	},
	{
		id: 'p03',
		title: 'Lantern Walk',
		year: 2021,
		aliases: [],
		art: 'lantern'
	},
	{
		id: 'p04',
		title: 'Copper Station',
		year: 1976,
		aliases: [],
		art: 'station'
	},
	{
		id: 'p05',
		title: 'Velvet Orbit',
		year: 2024,
		aliases: [],
		art: 'orbit'
	},
	{
		id: 'p06',
		title: 'Paper Wolves',
		year: 2011,
		aliases: [],
		art: 'wolves'
	},
	{
		id: 'p07',
		title: 'Salt Cathedral',
		year: 2004,
		aliases: [],
		art: 'cathedral'
	},
	{
		id: 'p08',
		title: 'Neon Orchard',
		year: 1988,
		aliases: [],
		art: 'orchard'
	},
	{
		id: 'p09',
		title: 'The Last Kettle',
		year: 2016,
		aliases: ['Last Kettle'],
		art: 'kettle'
	},
	{
		id: 'p10',
		title: 'Broken Compass',
		year: 1959,
		aliases: [],
		art: 'compass'
	},
	{
		id: 'p11',
		title: 'Quiet Thunder',
		year: 2009,
		aliases: [],
		art: 'thunder'
	},
	{
		id: 'p12',
		title: 'Honey Prison',
		year: 2018,
		aliases: [],
		art: 'honey'
	}
];

function svgFor(sample) {
	const title = escapeXml(sample.title);
	const scenes = {
		tide: `
			<rect width="600" height="900" fill="#07131f"/>
			<rect y="520" width="600" height="380" fill="#0c4a55"/>
			<circle cx="430" cy="180" r="70" fill="#f3e7c4"/>
			<path d="M0 620 C120 560 180 700 300 640 C420 580 480 700 600 630 L600 900 L0 900 Z" fill="#08343c"/>
			<path d="M0 700 C140 650 200 760 340 710 C460 660 520 780 600 720 L600 900 L0 900 Z" fill="#14606a"/>`,
		mile: `
			<rect width="600" height="900" fill="#e36b1e"/>
			<circle cx="300" cy="250" r="110" fill="#ffd36a"/>
			<rect y="560" width="600" height="340" fill="#6b2a12"/>
			<path d="M300 560 L430 900 L170 900 Z" fill="#1a120c"/>`,
		lantern: `
			<rect width="600" height="900" fill="#102418"/>
			<rect x="70" y="180" width="36" height="520" fill="#07140c"/>
			<rect x="200" y="240" width="28" height="460" fill="#07140c"/>
			<rect x="330" y="150" width="42" height="550" fill="#07140c"/>
			<rect x="470" y="220" width="30" height="480" fill="#07140c"/>
			<circle cx="88" cy="170" r="22" fill="#ffb703"/>
			<circle cx="214" cy="230" r="16" fill="#fb8500"/>
			<circle cx="351" cy="140" r="26" fill="#ffd166"/>
			<circle cx="485" cy="210" r="18" fill="#ffb703"/>`,
		station: `
			<rect width="600" height="900" fill="#8c3b24"/>
			<rect y="620" width="600" height="20" fill="#1c140f"/>
			<rect x="40" y="470" width="520" height="150" rx="70" fill="#2a2118"/>
			<circle cx="150" cy="640" r="48" fill="#14110e"/>
			<circle cx="450" cy="640" r="48" fill="#14110e"/>
			<rect x="250" y="250" width="16" height="230" fill="#1c140f"/>
			<circle cx="258" cy="230" r="40" fill="#d7d2cb" opacity="0.85"/>`,
		orbit: `
			<rect width="600" height="900" fill="#120814"/>
			<circle cx="300" cy="390" r="150" fill="#6a1b4a"/>
			<ellipse cx="300" cy="390" rx="280" ry="54" fill="none" stroke="#f2c6de" stroke-width="18" transform="rotate(-18 300 390)"/>
			<circle cx="120" cy="160" r="3" fill="#fff"/>
			<circle cx="480" cy="220" r="2" fill="#fff"/>
			<circle cx="200" cy="120" r="2" fill="#fff"/>
			<circle cx="520" cy="120" r="2.5" fill="#fff"/>`,
		wolves: `
			<rect width="600" height="900" fill="#e7e0d2"/>
			<path d="M90 620 L180 300 L250 470 L320 250 L410 500 L500 280 L540 620 Z" fill="#2b2926"/>
			<circle cx="250" cy="200" r="90" fill="#d9d0bd"/>`,
		cathedral: `
			<rect width="600" height="900" fill="#d5e4ea"/>
			<path d="M300 80 L430 360 L170 360 Z" fill="#f7fbfc"/>
			<rect x="185" y="360" width="230" height="360" fill="#f4f8f9"/>
			<path d="M140 720 L300 420 L460 720 Z" fill="#bcd0d8"/>
			<rect x="270" y="520" width="60" height="110" fill="#7fa3b0"/>`,
		orchard: `
			<rect width="600" height="900" fill="#24143a"/>
			<rect x="80" y="300" width="18" height="400" fill="#120a1c"/>
			<rect x="220" y="250" width="18" height="450" fill="#120a1c"/>
			<rect x="380" y="280" width="18" height="420" fill="#120a1c"/>
			<circle cx="89" cy="280" r="54" fill="#ff4d8d"/>
			<circle cx="229" cy="230" r="64" fill="#39f7c5"/>
			<circle cx="389" cy="260" r="58" fill="#ffe14a"/>
			<circle cx="500" cy="420" r="40" fill="#ff4d8d"/>`,
		kettle: `
			<rect width="600" height="900" fill="#3d2a22"/>
			<ellipse cx="300" cy="520" rx="170" ry="130" fill="#c0c4c8"/>
			<rect x="250" y="300" width="100" height="70" rx="16" fill="#9aa0a6"/>
			<path d="M470 470 C560 470 560 590 470 590" fill="none" stroke="#9aa0a6" stroke-width="22"/>
			<circle cx="300" cy="250" r="28" fill="#efeae3" opacity="0.7"/>
			<circle cx="250" cy="210" r="18" fill="#efeae3" opacity="0.45"/>`,
		compass: `
			<rect width="600" height="900" fill="#cbb892"/>
			<circle cx="300" cy="400" r="180" fill="none" stroke="#6b4b2a" stroke-width="10"/>
			<circle cx="300" cy="400" r="8" fill="#6b4b2a"/>
			<path d="M300 230 L330 400 L300 400 Z" fill="#9c2b2b"/>
			<path d="M300 570 L270 400 L300 400 Z" fill="#2c241c"/>
			<path d="M470 400 L300 370 L300 400 Z" fill="#9c2b2b"/>
			<path d="M130 400 L300 430 L300 400 Z" fill="#2c241c"/>`,
		thunder: `
			<rect width="600" height="900" fill="#5c6570"/>
			<rect y="0" width="600" height="280" fill="#3e4650"/>
			<path d="M340 180 L250 460 L330 460 L230 760 L430 400 L330 400 L410 180 Z" fill="#f5e27a"/>`,
		honey: `
			<rect width="600" height="900" fill="#e6a317"/>
			<g fill="#f6c453" stroke="#8a5a10" stroke-width="8">
				<polygon points="300,160 380,210 380,300 300,350 220,300 220,210"/>
				<polygon points="160,310 240,360 240,450 160,500 80,450 80,360"/>
				<polygon points="440,310 520,360 520,450 440,500 360,450 360,360"/>
				<polygon points="300,460 380,510 380,600 300,650 220,600 220,510"/>
			</g>
			<ellipse cx="300" cy="250" rx="28" ry="16" fill="#1c140c"/>`
	};
	const body = scenes[sample.art] ?? scenes.tide;
	return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
${body}
  <rect x="36" y="760" width="528" height="92" fill="#14110e" opacity="0.88"/>
  <text x="56" y="822" fill="#f6f1e7" font-family="Georgia, 'Times New Roman', serif" font-size="52">${title}</text>
</svg>
`;
}

function escapeXml(value) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;');
}

function writeSamples() {
	mkdirSync(inbox, { recursive: true });
	const posters = SAMPLES.map((sample) => {
		const file = `${sample.id}.svg`;
		writeFileSync(path.join(inbox, file), svgFor(sample));
		return {
			id: sample.id,
			title: sample.title,
			year: sample.year,
			aliases: sample.aliases,
			file
		};
	});
	writeFileSync(catalogPath, JSON.stringify({ posters }, null, '\t') + '\n');
	console.log(`wrote ${posters.length} sample posters into posters/inbox`);
}

function loadCatalog() {
	const raw = JSON.parse(readFileSync(catalogPath, 'utf8'));
	const posters = Array.isArray(raw) ? raw : raw.posters;
	if (!Array.isArray(posters) || posters.length === 0) {
		throw new Error('catalog.json needs a non-empty posters array');
	}
	const seen = new Set();
	return posters.map((entry, index) => {
		const id = String(entry.id ?? '').trim();
		const title = String(entry.title ?? '').trim();
		const file = String(entry.file ?? '').trim();
		if (!ID_RE.test(id)) throw new Error(`poster ${index}: id must be a short lowercase slug`);
		if (!title) throw new Error(`poster ${id}: title is empty`);
		if (!file || file !== path.basename(file) || !EXT_RE.test(file)) {
			throw new Error(`poster ${id}: file must be an image name in posters/inbox`);
		}
		if (seen.has(id)) throw new Error(`duplicate poster id ${id}`);
		seen.add(id);
		const srcFile = path.join(inbox, file);
		if (!existsSync(srcFile)) throw new Error(`poster ${id}: missing ${file}`);
		const year = entry.year == null || entry.year === '' ? null : Number(entry.year);
		if (year != null && !Number.isInteger(year)) throw new Error(`poster ${id}: year must be an integer`);
		const aliases = Array.isArray(entry.aliases) ? entry.aliases.map((alias) => String(alias).trim()).filter(Boolean) : [];
		return { id, title, year, aliases, file };
	});
}

function tsString(value) {
	return JSON.stringify(value);
}

function slugTitle(title) {
	return title
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);
}

function aliasesFor(title) {
	const aliases = [];
	const swaps = [
		['Part II', 'Part 2'],
		['Part III', 'Part 3'],
		['Part IV', 'Part 4'],
		["Philosopher's Stone", "Sorcerer's Stone"]
	];
	for (const [from, to] of swaps) {
		if (title.includes(from)) aliases.push(title.replace(from, to));
	}
	return aliases;
}

function loadTitleIndex() {
	const scriptPath = path.join(root, 'scripts', 'download-posters.mjs');
	const map = new Map();
	if (!existsSync(scriptPath)) return map;
	const source = readFileSync(scriptPath, 'utf8');
	for (const match of source.matchAll(/\["((?:\\.|[^"\\])*)",\s*(\d{4})\]/g)) {
		const title = match[1].replace(/\\"/g, '"');
		map.set(slugTitle(title), { title, year: Number(match[2]) });
	}
	return map;
}

function loadManifestEntries(dirName, keyName = 'posters') {
	const manifestPath = path.join(root, dirName, 'manifest.json');
	if (!existsSync(manifestPath)) return null;
	const raw = JSON.parse(readFileSync(manifestPath, 'utf8'));
	if (!Array.isArray(raw[keyName])) return null;
	return new Map(raw[keyName].map((entry) => [entry.file, entry]));
}

/** Posters dropped in ./posters and ./albums, skipping the sample inbox. */
function loadLibrary() {
	const posters = [];
	const seen = new Set();

	const movieDir = path.join(root, 'posters');
	if (existsSync(movieDir)) {
		const titles = loadTitleIndex();
		const manifest = loadManifestEntries('posters', 'posters');
		const names = readdirSync(movieDir)
			.filter((name) => EXT_RE.test(name))
			.sort();
		for (const name of names) {
			const sourcePath = path.join(movieDir, name);
			if (statSync(sourcePath).size < 8000) continue;
			const fromManifest = manifest?.get(name);
			const stem = name.replace(/\.[^.]+$/, '').replace(/^\d+-/, '');
			const known = titles.get(stem);
			const title = String(fromManifest?.title || known?.title || '').trim();
			const yearValue = fromManifest?.year ?? known?.year ?? null;
			const year = Number.isInteger(yearValue) ? yearValue : null;
			if (!title) {
				console.warn(`skip ${name}: no title`);
				continue;
			}
			const num = name.match(/^(\d+)-/);
			const id = num ? `m${num[1]}` : stem.slice(0, 40);
			if (!ID_RE.test(id) || seen.has(id)) {
				console.warn(`skip ${name}: bad or duplicate id ${id}`);
				continue;
			}
			seen.add(id);
			posters.push({
				id,
				kind: 'movie',
				title,
				artist: null,
				year,
				aliases: aliasesFor(title),
				file: name,
				sourcePath
			});
		}
	}

	const albumDir = path.join(root, 'albums');
	if (existsSync(albumDir)) {
		const manifest = loadManifestEntries('albums', 'albums');
		const names = readdirSync(albumDir)
			.filter((name) => EXT_RE.test(name))
			.sort();
		for (const name of names) {
			const sourcePath = path.join(albumDir, name);
			if (statSync(sourcePath).size < 8000) continue;
			const fromManifest = manifest?.get(name);
			const stem = name.replace(/\.[^.]+$/, '').replace(/^\d+-/, '');
			const title = String(fromManifest?.title || '').trim();
			const artist = fromManifest?.artist ? String(fromManifest.artist).trim() : null;
			const yearValue = fromManifest?.year ?? null;
			const year = Number.isInteger(yearValue) ? yearValue : null;
			if (!title) {
				console.warn(`skip album ${name}: no title`);
				continue;
			}
			const num = name.match(/^(\d+)-/);
			const id = num ? `a${num[1]}` : `a-${stem}`.slice(0, 40);
			if (!ID_RE.test(id) || seen.has(id)) {
				console.warn(`skip album ${name}: bad or duplicate id ${id}`);
				continue;
			}
			seen.add(id);
			posters.push({
				id,
				kind: 'album',
				title,
				artist,
				year,
				aliases: [],
				file: name,
				sourcePath
			});
		}
	}

	return posters;
}

function writeData(posters) {
	mkdirSync(staticDir, { recursive: true });
	const installed = posters.map((poster) => {
		const ext = path.extname(poster.file).toLowerCase();
		const filename = `${poster.id}${ext}`;
		copyFileSync(poster.sourcePath ?? path.join(inbox, poster.file), path.join(staticDir, filename));
		return { ...poster, src: `/posters/${filename}` };
	});
	const keep = new Set(installed.map((poster) => path.basename(poster.src)));
	for (const name of readdirSync(staticDir)) {
		if (!keep.has(name)) unlinkSync(path.join(staticDir, name));
	}

	const rows = installed
		.map((poster) => {
			const kind = poster.kind ?? 'movie';
			const artistPart = poster.artist ? `, artist: ${tsString(poster.artist)}` : '';
			return `\t{ id: ${tsString(poster.id)}, kind: ${tsString(kind)}, title: ${tsString(poster.title)}${artistPart}, year: ${
				poster.year == null ? 'null' : poster.year
			}, aliases: ${tsString(poster.aliases)}, src: ${tsString(poster.src)} }`;
		})
		.join(',\n');

	const source = `// Generated by scripts/install-posters.mjs. Drop images in posters/ or albums/, then npm run posters.

export type PosterKind = 'movie' | 'album';

export interface Poster {
	id: string;
	kind: PosterKind;
	title: string;
	artist?: string;
	year: number | null;
	aliases: string[];
	src: string;
}

export const POSTER_DATA: Poster[] = [
${rows}
];
`;
	writeFileSync(outTs, source);
	console.log(`installed ${installed.length} posters`);
}

const library = loadLibrary();
if (library.length > 0) {
	writeData(library);
} else {
	if (!existsSync(catalogPath)) writeSamples();
	writeData(loadCatalog());
}
