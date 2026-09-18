/** Two isometric slabs at the angle every icon in the set is drawn at: one lit face, one in
 *  shade. No interior strokes, so it holds together down to a favicon, and the lower slab takes
 *  `currentColor` so the mark follows the theme it sits in. */
export function Brand(){
 return <a className="brand aa-brand" href="#" aria-label="Archie and Anie home"><svg className="aa-logo" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6l16 9.2-16 9.2-16-9.2z" fill="#6348c9"/><path className="aa-logo-shade" d="M24 23.6l16 9.2-16 9.2-16-9.2z" fill="currentColor" opacity=".28"/></svg><span>archie<span className="brand-and">&</span>anie<span className="brand-dot">.</span></span></a>
}
