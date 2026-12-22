/**
 * Helpers for showing text from downloaded data files. Nothing from a data file may reach
 * the page as HTML: hover boxes are rendered as text by TipLines.svelte.
 */

/** Plain text, or text with a style */
export type TipPart = string | { text: string; style: 'b' | 'pos' | 'neg' };

export interface TipLine {
    parts: TipPart[];
    small?: boolean;
}

export const b = (text: string): TipPart => ({ text, style: 'b' });
export const line = (...parts: TipPart[]): TipLine => ({ parts });
export const small = (...parts: TipPart[]): TipLine => ({ parts, small: true });

/** For APIs that only take HTML strings (Leaflet tooltips) */
export const escapeHtml = (text: unknown): string =>
    String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** Link address from a data file: https only (no javascript:, data: ...), otherwise no link */
export const safeUrl = (url: unknown): string | undefined =>
    typeof url === 'string' && /^https:\/\/[^\s]+$/i.test(url) ? url : undefined;
