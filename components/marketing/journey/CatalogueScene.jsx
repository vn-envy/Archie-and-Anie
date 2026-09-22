import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { BrandCharacters } from './BrandCharacters';

const components = [
  ['form', 'Form submission'], ['attach', 'File attachment'],
  ['session', 'User session'], ['client', 'Web interface'],
  ['model', 'Model inference'], ['memory', 'Agent memory'],
  ['retrieval', 'Knowledge retrieval'], ['database', 'Database'],
  ['tool', 'Tool use'], ['worker', 'Background worker'],
  ['approval', 'Human approval'], ['checkout', 'Checkout'],
  ['transfer', 'Payment transfer'], ['invoice', 'Invoice'],
  ['stream', 'Streaming response'], ['complete', 'Completion'],
].map(([id, label]) => ({ id, label }));
const choices = [0, 2, 4, 6, 8, 10, 12, 14];
const selectionTimes = [.62, .77, .95, 1.10, 1.21, 1.31, 1.40, 1.48];
const sourcePhrases = [
  ['A customer submits a ', 'refund request', '.'],
  ['Inferred context: ', 'customer session', ''],
  ['An ', 'assistant', ' checks the request.'],
  ['Retrieve the ', 'refund policy', '.'],
  ['Look up the ', 'order details', '.'],
  ['Ask a person to ', 'approve', ' the refund.'],
  ['Send the approved ', 'refund', '.'],
  ['Give the customer a ', 'reply', '.'],
];
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

// Each move ends with a hold. The list follows page progress; it never captures
// vertical wheel events or takes over scrolling inside this fixed scene.
function positionAt(progress) {
  if (progress <= selectionTimes[0]) return choices[0];
  for (let index = 1; index < selectionTimes.length; index++) {
    const end = selectionTimes[index];
    if (progress <= end) {
      const start = selectionTimes[index - 1] + Math.min(.055, (end - selectionTimes[index - 1]) * .4);
      return choices[index - 1] + (choices[index] - choices[index - 1]) * smooth((progress - start) / (end - start));
    }
  }
  return choices.at(-1);
}

export default function CatalogueScene({ progress = 1, motion = true, reduced = false }) {
  const [manualPosition, setManualPosition] = useState(null);
  useEffect(() => { setManualPosition(null); }, [progress]);
  const scrollPosition = positionAt(progress);
  const position = manualPosition ?? (reduced ? Math.round(scrollPosition) : scrollPosition);
  const current = clamp(Math.round(position), 0, components.length - 1);
  const selected = components[current];
  const matched = Math.abs(position - current) < .09 && choices.includes(current);
  const journeyIndex = clamp(Math.round(position / 2), 0, choices.length - 1);
  const phrase = sourcePhrases[journeyIndex];
  const selectedCount = Math.max(1, selectionTimes.filter(time => progress >= time - .015).length);
  const browse = index => setManualPosition(clamp(index, 0, components.length - 1));
  const onKeyDown = event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Home') browse(0);
    else if (event.key === 'End') browse(components.length - 1);
    else browse(current + (event.key === 'ArrowRight' ? 1 : -1));
  };
  return <section className="catalogue-scene" aria-label="Archie selects reusable components" data-motion={motion && !reduced}>
    <p className="catalogue-source" aria-label={journeyIndex === 1 ? phrase.join('') : `From your workflow: ${phrase.join('')}`}>
      <span>{phrase[0]}</span><mark>{phrase[1]}</mark><span>{phrase[2]}</span>
    </p>
    <div className="catalogue-browser">
      <div className="catalogue-viewport" role="listbox" aria-label="Component library" aria-activedescendant={`library-${selected.id}`} tabIndex={0} onKeyDown={onKeyDown}>
        <div className="catalogue-track" style={{ '--library-position': position }}>
          {components.map((component, index) => {
            const distance = Math.abs(position - index);
            return <div key={component.id} id={`library-${component.id}`} role="option" aria-selected={index === current} className="catalogue-item" data-selected={index === current && matched} style={{ opacity: Math.max(.16, 1 - distance * .42) }} onClick={() => browse(index)}>
              <span className="catalogue-item-image"><img src={`/icon-library/svg/light/${component.id}.svg`} alt="" draggable="false" width="150" height="150" /></span>
              <span className="catalogue-item-name">{component.label}</span>
              <span className="catalogue-match" aria-hidden="true"><Check size={12} strokeWidth={1.7} /> {component.id === 'session' ? 'Suggested' : 'Matched'}</span>
            </div>;
          })}
        </div>
      </div>
      <div className="catalogue-browse-controls">
        <button type="button" aria-label="Previous library component" disabled={current === 0} onClick={() => browse(current - 1)}><ChevronLeft size={20} strokeWidth={1.3} /></button>
        <button type="button" aria-label="Next library component" disabled={current === components.length - 1} onClick={() => browse(current + 1)}><ChevronRight size={20} strokeWidth={1.3} /></button>
      </div>
    </div>
    <div className="catalogue-collection">
      <div className="catalogue-selection-label">
        <span className="catalogue-archie"><BrandCharacters selectedCharacter="archie" /></span>
        <span>Selected for your flow <span className="catalogue-count">{selectedCount} / 8</span></span>
      </div>
      <div className="catalogue-tray" role="list" aria-label="Components selected for the refund journey">
        {choices.map((componentIndex, index) => {
          const component = components[componentIndex];
          const collected = index < selectedCount;
          return <div key={component.id} role="listitem" className="catalogue-collected" data-collected={collected} title={`${component.label}${collected ? ' — selected' : ' — next'}`} aria-label={`${component.label}, ${collected ? 'selected' : 'next'}`}>
            <img src={`/icon-library/svg/light/${component.id}.svg`} alt="" draggable="false" width="48" height="48" />
            {collected && <span className="catalogue-collected-dot" />}
          </div>;
        })}
      </div>
    </div>
  </section>;
}
