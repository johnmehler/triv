/** Starting Gaussian standard deviation, in pixels of the 480-wide frame. */
export const MAX_SIGMA = 36;

/** Stop timer-driven unblurring at 90% (10% from completion) until reveal or a correct guess. */
export const MAX_REVEAL_PROGRESS = 0.9;

/** 0 at the first instant, {@link MAX_REVEAL_PROGRESS} when the clock runs out. Linear, so the blur falls at a constant rate. */
export function revealProgress(elapsedMs: number, durationMs: number): number {
	if (durationMs <= 0) return MAX_REVEAL_PROGRESS;
	return Math.min(MAX_REVEAL_PROGRESS, Math.max(0, elapsedMs / durationMs));
}

/** Gaussian std deviation for this moment. `progress` 0 is fully blurred, 1 is sharp. */
export function sigmaFor(progress: number, maxSigma = MAX_SIGMA): number {
	const p = Math.min(1, Math.max(0, progress));
	return maxSigma * (1 - p);
}

/**
 * Sliding-window box blur along one axis. Edge pixels are clamped.
 * `horizontal` blurs each row; otherwise each column.
 */
function blurAxis(
	src: Uint8ClampedArray,
	dst: Uint8ClampedArray,
	width: number,
	height: number,
	radius: number,
	horizontal: boolean
): void {
	const windowSize = radius * 2 + 1;
	const inv = 1 / windowSize;
	const primary = horizontal ? width : height;
	const secondary = horizontal ? height : width;

	for (let s = 0; s < secondary; s++) {
		const at = (p: number) => {
			const x = horizontal ? p : s;
			const y = horizontal ? s : p;
			return (y * width + x) * 4;
		};

		let r = 0;
		let g = 0;
		let b = 0;
		let a = 0;
		for (let k = -radius; k <= radius; k++) {
			const i = at(Math.min(primary - 1, Math.max(0, k)));
			r += src[i];
			g += src[i + 1];
			b += src[i + 2];
			a += src[i + 3];
		}

		for (let p = 0; p < primary; p++) {
			const i = at(p);
			dst[i] = r * inv;
			dst[i + 1] = g * inv;
			dst[i + 2] = b * inv;
			dst[i + 3] = a * inv;

			const ir = at(Math.min(primary - 1, Math.max(0, p - radius)));
			const ia = at(Math.min(primary - 1, Math.max(0, p + radius + 1)));
			r += src[ia] - src[ir];
			g += src[ia + 1] - src[ir + 1];
			b += src[ia + 2] - src[ir + 2];
			a += src[ia + 3] - src[ir + 3];
		}
	}
}

/**
 * Three box passes, which read as a Gaussian at `radius`.
 * Writes back into `pixels`. `scratch` must be the same length.
 */
export function gaussianBlurRGBA(
	pixels: Uint8ClampedArray,
	width: number,
	height: number,
	radius: number,
	scratch: Uint8ClampedArray
): void {
	if (radius < 1 || width < 1 || height < 1) return;
	const box = Math.max(1, Math.round(radius * 0.45));
	for (let pass = 0; pass < 3; pass++) {
		blurAxis(pixels, scratch, width, height, box, true);
		blurAxis(scratch, pixels, width, height, box, false);
	}
}
