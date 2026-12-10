// Sanity checks for the unblur schedule and title matching.
import { gaussianBlurRGBA, revealProgress, sigmaFor } from '../shared/blur.ts';
import { pointsForCorrect } from '../shared/types.ts';
import { matchesTitle, normalizeTitle } from '../shared/guess.ts';
import { makeChoices, POSTERS } from '../shared/posters.ts';

function assert(cond, message) {
	if (!cond) throw new Error(message);
}

assert(revealProgress(0, 20_000) === 0, 'start is fully hidden');
assert(revealProgress(20_000, 20_000) === 1, 'end is sharp');
assert(revealProgress(10_000, 20_000) === 0.5, 'midpoint is halfway');
assert(sigmaFor(0, 40) === 40, 'full blur at the start');
assert(sigmaFor(0.5, 40) === 20, 'blur falls in a straight line');
assert(sigmaFor(1, 40) === 0, 'no blur at the end');

const width = 24;
const height = 8;
const pixels = new Uint8ClampedArray(width * height * 4);
for (let i = 0; i < pixels.length; i += 4) {
	pixels[i] = 0;
	pixels[i + 1] = 0;
	pixels[i + 2] = 0;
	pixels[i + 3] = 255;
}
const spike = (12 + 4 * width) * 4;
pixels[spike] = 255;
pixels[spike + 1] = 255;
pixels[spike + 2] = 255;
const scratch = new Uint8ClampedArray(pixels.length);
gaussianBlurRGBA(pixels, width, height, 4, scratch);

const neighbor = (13 + 4 * width) * 4;
assert(pixels[neighbor] > 0, 'blur spreads a spike into its neighbor');
assert(pixels[spike] < 255, 'the spike itself gets pulled down');

let solid = true;
const flat = new Uint8ClampedArray(width * height * 4);
for (let i = 0; i < flat.length; i += 4) {
	flat[i] = 40;
	flat[i + 1] = 90;
	flat[i + 2] = 140;
	flat[i + 3] = 255;
}
gaussianBlurRGBA(flat, width, height, 3, scratch);
for (let i = 0; i < flat.length; i += 4) {
	if (Math.abs(flat[i] - 40) > 1 || Math.abs(flat[i + 1] - 90) > 1 || Math.abs(flat[i + 2] - 140) > 1) {
		solid = false;
		break;
	}
}
assert(solid, 'a flat color survives the blur');

assert(normalizeTitle('  The Glass Tide! ') === 'glass tide', 'articles and punctuation drop');
assert(matchesTitle('glass tide', { title: 'Glass Tide' }), 'exact title matches');
assert(matchesTitle('The Glass Tide', { title: 'Glass Tide' }), 'article does not matter');
assert(matchesTitle('glas tide', { title: 'Glass Tide' }), 'a small typo still counts');
assert(matchesTitle('last kettle', { title: 'The Last Kettle', aliases: ['Last Kettle'] }), 'alias matches');
assert(!matchesTitle('tide', { title: 'Glass Tide' }), 'a fragment is not enough');
assert(!matchesTitle('nope', { title: 'Glass Tide' }), 'a wrong guess misses');

const sample = POSTERS[0];
const set = makeChoices(sample);
assert(set.choices.length === 4, 'four choices');
assert(new Set(set.choices).size === 4, 'choices are distinct');
assert(set.choices[set.answer] === sample.title, 'the answer index points at the poster');
assert(set.answer >= 0 && set.answer < 4, 'answer index is in range');

assert(pointsForCorrect(0, 20_000) === 100, 'an instant hit is full points');
assert(pointsForCorrect(10_000, 20_000) === 50, 'halfway is half the points');
assert(pointsForCorrect(19_000, 20_000) === 5, 'one second left is a sliver');
assert(pointsForCorrect(20_000, 20_000) === 0, 'the deadline is worth nothing');
assert(pointsForCorrect(25_000, 20_000) === 0, 'past the deadline stays at nothing');

console.log('race checks passed');
