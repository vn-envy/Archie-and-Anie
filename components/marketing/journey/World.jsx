import {useEffect, useRef} from 'react';
import {BrandCharacters} from './BrandCharacters';

const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function World({progress = 0, motion = true, reduced = false, selectedCharacter, source, onReady}) {
  const ready = useRef(onReady);
  useEffect(() => { ready.current?.(); }, []);
  const phase = Math.min(4, Math.max(0, progress));
  const handover = ease((phase - 2.28) / .5);
  // The parent owns the story clock. These layers never run independent animation,
  // so Pause, tab visibility, and reduced motion cannot leave a background playing.
  return <div className="world world--paper" aria-hidden="true" data-motion={motion && !reduced ? 'playing' : 'still'} data-source={source}>
    <div className="world-paper world-paper--light" />
    <div className="world-paper world-paper--dark" style={{opacity: handover}} />
    <div className="world-paper-light" style={{opacity: handover * .68}} />
    <div className="world-paper-characters" style={{opacity: phase<1.5?0:1}}>
      <BrandCharacters night={handover} handover={handover} selectedCharacter={selectedCharacter} />
    </div>
  </div>;
}
