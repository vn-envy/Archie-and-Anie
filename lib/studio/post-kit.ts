import { shareText } from '../commerce/offer';
import { surfaceCopy } from './copy';
/** What each network gets: the caption, where the link goes, and the composer to open. Pure, so
 *  the dialog stays about state and the wording can be tested. */
export type Network = 'x' | 'linkedin' | 'other' | 'readme';
/** X counts a link as 23 characters and allows 280; a long title is cut so the post still fits. */
const X_TITLE = 90;
const short = (title: string, max: number, subject?: 'general') => { const t = title.trim().replace(/\s+/g, ' ') || surfaceCopy(subject).shareFallbackTitle; return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t; };
/** The post body, without the link. On X the composer's url field carries the link; everywhere
 *  else it goes into the text, because LinkedIn and native share targets only carry what is pasted.
 *  `subject` is the diagram's (Architecture.subject): an untitled general diagram is not called an architecture. */
export function caption(network: Network, title: string, subject?: 'general') {
    return network === 'x' ? shareText(short(title, X_TITLE, subject), 'x') : shareText(short(title, 200, subject), network === 'linkedin' ? 'linkedin' : 'other');
}
/** Exactly what should end up in the post, for "Copy caption". */
export const withLink = (network: Network, body: string, url?: string) => !url ? body : network === 'x' ? `${body}\n\n${url}` : `${body}\n\nPlay it: ${url}`;
export function composerUrl(network: 'x' | 'linkedin', text: string, url: string) {
    return network === 'x' ? `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` : `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}
export const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'diagram';
