import { MAX_SIGMA, sigmaFor } from '../../../shared/blur';

/** Internal frame. CSS scales it up. */
export const FRAME_W = 480;
export const FRAME_H = 720;

/** Extra clamped pixels so the Gaussian kernel never samples empty space. */
const PAD = Math.ceil(MAX_SIGMA * 3);

/**
 * Draws a poster, then unblurs it with a Gaussian whose std deviation
 * falls in a straight line from {@link MAX_SIGMA} to 0.
 */
export class UnblurRenderer {
	private source: HTMLCanvasElement | null = null;
	private padded: HTMLCanvasElement | null = null;
	private scratch: HTMLCanvasElement | null = null;

	load(image: HTMLImageElement, fit: 'cover' | 'contain' = 'cover'): void {
		const source = document.createElement('canvas');
		source.width = FRAME_W;
		source.height = FRAME_H;
		const ctx = source.getContext('2d');
		if (!ctx) return;

		const iw = image.naturalWidth;
		const ih = image.naturalHeight;
		ctx.fillStyle = '#1c1915';
		ctx.fillRect(0, 0, FRAME_W, FRAME_H);
		if (iw > 0 && ih > 0) {
			const scale =
				fit === 'contain' ? Math.min(FRAME_W / iw, FRAME_H / ih) : Math.max(FRAME_W / iw, FRAME_H / ih);
			const dw = iw * scale;
			const dh = ih * scale;
			ctx.drawImage(image, (FRAME_W - dw) / 2, (FRAME_H - dh) / 2, dw, dh);
		}

		const padded = document.createElement('canvas');
		padded.width = FRAME_W + PAD * 2;
		padded.height = FRAME_H + PAD * 2;
		const pctx = padded.getContext('2d');
		if (!pctx) return;
		pctx.drawImage(source, PAD, PAD);
		// Stretch the edge pixels outward so the blur clamps instead of fading to nothing.
		pctx.drawImage(source, 0, 0, FRAME_W, 1, PAD, 0, FRAME_W, PAD);
		pctx.drawImage(source, 0, FRAME_H - 1, FRAME_W, 1, PAD, PAD + FRAME_H, FRAME_W, PAD);
		pctx.drawImage(source, 0, 0, 1, FRAME_H, 0, PAD, PAD, FRAME_H);
		pctx.drawImage(source, FRAME_W - 1, 0, 1, FRAME_H, PAD + FRAME_W, PAD, PAD, FRAME_H);
		pctx.drawImage(source, 0, 0, 1, 1, 0, 0, PAD, PAD);
		pctx.drawImage(source, FRAME_W - 1, 0, 1, 1, PAD + FRAME_W, 0, PAD, PAD);
		pctx.drawImage(source, 0, FRAME_H - 1, 1, 1, 0, PAD + FRAME_H, PAD, PAD);
		pctx.drawImage(source, FRAME_W - 1, FRAME_H - 1, 1, 1, PAD + FRAME_W, PAD + FRAME_H, PAD, PAD);

		const scratch = document.createElement('canvas');
		scratch.width = padded.width;
		scratch.height = padded.height;

		this.source = source;
		this.padded = padded;
		this.scratch = scratch;
	}

	/** `progress` is 0 (full blur) → 1 (sharp). Repaint every call so the falloff stays smooth. */
	paint(dest: HTMLCanvasElement, progress: number): void {
		if (!this.source || !this.padded || !this.scratch) return;
		if (dest.width !== FRAME_W || dest.height !== FRAME_H) {
			dest.width = FRAME_W;
			dest.height = FRAME_H;
		}

		const ctx = dest.getContext('2d');
		const sctx = this.scratch.getContext('2d');
		if (!ctx || !sctx) return;

		const sigma = sigmaFor(progress);
		if (sigma < 0.4) {
			ctx.filter = 'none';
			ctx.drawImage(this.source, 0, 0);
			return;
		}

		sctx.clearRect(0, 0, this.scratch.width, this.scratch.height);
		sctx.filter = `blur(${sigma}px)`;
		sctx.drawImage(this.padded, 0, 0);
		sctx.filter = 'none';

		ctx.filter = 'none';
		ctx.drawImage(this.scratch, PAD, PAD, FRAME_W, FRAME_H, 0, 0, FRAME_W, FRAME_H);
	}
}
