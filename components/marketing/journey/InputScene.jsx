import { useId } from 'react';

const inputs = [
  { id: 'document', label: 'Markdown', file: 'refund-workflow.md' },
  { id: 'github', label: 'GitHub repo', file: 'refund-service / README.md' },
  { id: 'image', label: 'Sketch or image', file: 'refund-flow.jpg' },
];

function InputGlyph({ type }) {
  return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
    {type === 'document' && <><path d="M5 2.5h7l3 3V17H5Z" /><path d="M12 2.5V6h3M7.5 9h5M7.5 12h5" /></>}
    {type === 'github' && <><circle cx="6" cy="4" r="2" /><circle cx="14" cy="5" r="2" /><circle cx="6" cy="16" r="2" /><path d="M6 6v8M14 7v2a3 3 0 0 1-3 3H6" /></>}
    {type === 'image' && <><rect x="2.5" y="3.5" width="15" height="13" rx="1" /><circle cx="7" cy="7.5" r="1.5" /><path d="m3 14 5-5 3 3 2-2 4 4" /></>}
  </svg>;
}

function DocumentArtifact() {
  return <svg className="input-artifact" viewBox="0 0 320 350" role="img" aria-label="Markdown document describing a refund request, AI assistant, policy check, order lookup, human approval, refund, and reply.">
    <path className="input-paper-depth" d="M37 30h228l22 23v273H37Z" />
    <path className="input-paper" d="M30 23h228l22 23v273H30Z" />
    <path className="input-fold" d="M258 23v23h22" />
    <text x="49" y="53" className="input-mono input-file-kicker">MARKDOWN</text>
    <text x="49" y="96" className="input-doc-title"># Refund workflow</text>
    <text x="49" y="126" className="input-body-text">A customer asks for a refund.</text>
    <path d="M49 147H259" stroke="#dce4ec" />
    <g className="input-body-text">
      <text x="49" y="169"><tspan className="input-token">1.</tspan> Ask the AI assistant</text>
      <text x="49" y="193"><tspan className="input-token">2.</tspan> Check the policy</text>
      <text x="49" y="217"><tspan className="input-token">3.</tspan> Look up their order</text>
      <text x="49" y="241"><tspan className="input-token">4.</tspan> Get human approval</text>
      <text x="49" y="265"><tspan className="input-token">5.</tspan> Issue the refund</text>
      <text x="49" y="289"><tspan className="input-token">6.</tspan> Send a clear reply</text>
    </g>
    <path d="M47 158v133" stroke="#87b3b1" strokeWidth="2" opacity=".25" />
  </svg>;
}

function RepositoryArtifact() {
  return <svg className="input-artifact" viewBox="0 0 320 350" role="img" aria-label="A GitHub repository with a README describing the same refund workflow, plus routes, policy, approval and payments source files.">
    <rect className="input-paper-depth" x="18" y="31" width="292" height="295" rx="5" />
    <rect className="input-paper" x="11" y="24" width="292" height="295" rx="5" />
    <path d="M12 57h290" stroke="#dce4ec" />
    <g fill="#a3b3c5"><circle cx="28" cy="41" r="2" /><circle cx="38" cy="41" r="2" /><circle cx="48" cy="41" r="2" /></g>
    <text x="66" y="45" className="input-mono input-file-kicker">refund-service</text>
    <path d="M28 82h7l3 3h12v10H28Z" fill="#e5ebf4" stroke="#8097b4" strokeWidth="1" />
    <text x="59" y="93" className="input-mono input-repo-title">main /</text>
    <path d="M35 104v87m0-72h12m-12 24h12m-12 24h12m-12 24h12" stroke="#c2cedc" fill="none" />
    <rect x="46" y="108" width="234" height="23" rx="3" fill="#ede9f7" />
    <g className="input-mono input-tree-text">
      <text x="54" y="124" fill="#78649e">README.md</text>
      <text x="54" y="148">routes/refunds.ts</text>
      <text x="54" y="172">policy.ts</text>
      <text x="54" y="196">approval.ts · payments.ts</text>
    </g>
    <path d="M28 211h258" stroke="#dce4ec" />
    <text x="28" y="237" className="input-doc-title">Refund workflow</text>
    <text x="28" y="259" className="input-body-text">Request → AI assistant → policy</text>
    <text x="28" y="279" className="input-body-text">Order → human approval</text>
    <text x="28" y="299" className="input-body-text">Refund → reply</text>
  </svg>;
}

function SketchArtifact({ markerId }) {
  const boxes = [
    [31, 88, 'Request', 'blue'], [185, 88, 'AI assistant', 'purple'],
    [185, 143, 'Policy', 'teal'], [31, 143, 'Order', 'teal'],
    [31, 198, 'Human approval', 'amber'], [185, 198, 'Refund', 'amber'],
    [185, 253, 'Reply', 'blue'],
  ];
  return <svg className="input-artifact" viewBox="0 0 320 350" role="img" aria-label="A rough whiteboard sketch showing request, AI assistant, policy, order lookup, human approval, refund and reply connected in that sequence.">
    <defs><marker id={markerId} viewBox="0 0 7 7" refX="6" refY="3.5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="m1 1 4.5 2.5L1 6" fill="none" stroke="#7891a5" strokeWidth="1" /></marker></defs>
    <rect className="input-paper-depth" x="17" y="32" width="293" height="294" rx="3" />
    <rect className="input-paper" x="10" y="25" width="293" height="294" rx="3" />
    <path d="M28 44h13M28 44v13M285 44h-13M285 44v13M28 301h13M28 301v-13M285 301h-13M285 301v-13" stroke="#c4d0dc" strokeWidth="1" />
    <text x="157" y="68" textAnchor="middle" className="input-sketch-title">refund flow</text>
    <path d="M111 77h91" stroke="#a4b7c9" strokeWidth="1" strokeLinecap="round" />
    <g fill="none" stroke="#7891a5" strokeWidth="1.2" markerEnd={`url(#${markerId})`}>
      <path d="M129 108h50" /><path d="M234 128v9" /><path d="M185 163h-50" /><path d="M80 183v9" /><path d="M129 218h50" /><path d="M234 238v9" />
    </g>
    {boxes.map(([x, y, label, tone]) => <g key={label}>
      <path className={`input-sketch-box input-sketch-box-${tone}`} d={`M${x} ${y + 1}L${x + 97} ${y}L${x + 98} ${y + 39}L${x + 1} ${y + 40}Z`} />
      <text x={x + 49} y={y + 25} textAnchor="middle" className="input-sketch-label">{label}</text>
    </g>)}
  </svg>;
}

export default function InputScene({ source = 'document', onSource, progress = 0, reduced = false }) {
  const markerId = `input-sketch-arrow-${useId().replace(/:/g, '')}`;
  const selected = inputs.some(input => input.id === source) ? source : 'document';
  return <section className="input-scene" aria-label="Three ways to bring your workflow" data-source={selected} data-reduced={reduced || undefined}>
    <div className="input-source-controls" role="group" aria-label="Choose an example input">
      {inputs.map(input => <button key={input.id} type="button" aria-pressed={input.id === selected} onClick={() => onSource?.(input.id)}>
        <InputGlyph type={input.id} /><span>{input.label}</span><i aria-hidden="true" />
      </button>)}
    </div>
    <div className="input-artifacts">
      {inputs.map(input => <figure key={input.id} className={`input-source input-source-${input.id}`} data-selected={input.id === selected}>
        {input.id === 'document' ? <DocumentArtifact /> : input.id === 'github' ? <RepositoryArtifact /> : <SketchArtifact markerId={markerId} />}
        <figcaption>{input.file}</figcaption>
      </figure>)}
    </div>
    <p className="input-scene-footnote">A document, repo, or sketch. Your starting point.</p>
  </section>;
}
