'use client';

import {useEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent} from 'react';
import {ArrowLeft, ArrowRight, Pause, Play} from 'lucide-react';
import {Carousel, CarouselContent, CarouselItem, type CarouselApi} from '@/components/ui/carousel';
import LibraryIconAsset from './journey/LibraryIcon';
import './persona-stories.css';

// The shared asset renderer is JavaScript; keep its call site typed here.
const LibraryIcon = LibraryIconAsset as ComponentType<{
  id: string; animated: boolean; playing: boolean; reduced: boolean;
  assetBase: string; staticBase: string; x: number; y: number; width: number; height: number;
}>;

const stories = [
  {
    role: 'Vibe coders', title: 'You shipped it. Now show how it works.',
    problem: 'The app works. The explanation is somewhere in 400 chat messages.',
    story: 'Bring your repo. Turn the pieces you built into a system map you can check, edit, and share.',
    outcome: 'A map for the next person. Even if that person is you.',
    use: 'Docs & handoffs', accent: '#537fae', wash: '#edf3fb',
    nodes: [['client','Your app'],['gateway','API'],['database','Database'],['worker','Worker']],
    flow: 'Your app connects to an API, database, and background worker.',
  },
  {
    role: 'Solo builders', title: 'One builder. A whole product story.',
    problem: 'You built the product. Now you’re also its entire marketing department.',
    story: 'Turn a process document into a moving explainer for your landing page. Let customers follow what happens after they click.',
    outcome: 'A homepage that does some of the explaining for you.',
    use: 'Landing pages & onboarding', accent: '#7560a7', wash: '#f1edf8',
    nodes: [['form','Request'],['queue','Queue'],['worker','Run job'],['alert','Notify']],
    flow: 'A customer request enters a queue, a worker runs the job, and the customer is notified.',
  },
  {
    role: 'Product designers', title: 'Show the journey between the screens.',
    problem: 'The screens look great. The handoff still needs a ten-minute explanation.',
    story: 'Bring a flow sketch. Connect the user’s actions, system responses, and next steps in one visual language.',
    outcome: 'An editable SVG for the design. A moving story for the review.',
    use: 'UX reviews & design handoffs', accent: '#347e78', wash: '#ebf5f2',
    nodes: [['mobile','Open app'],['form','Sign up'],['session','Session'],['client','Dashboard']],
    flow: 'A user opens the app, signs up, starts a session, and reaches their dashboard.',
  },
  {
    role: 'Founders', title: 'Make the “how it works” slide work.',
    problem: 'Slide nine is a wall of boxes. You’re already saying, “Bear with me.”',
    story: 'Show the few steps that make your product useful. Follow a customer request through AI, human review, and the final action.',
    outcome: 'A product story people can follow before you finish the sentence.',
    use: 'Pitch decks & customer demos', accent: '#976d31', wash: '#faf3e8',
    nodes: [['form','Request'],['model','AI assistant'],['approval','Review'],['transfer','Payment']],
    flow: 'A customer request reaches an AI assistant, is reviewed by a person, and leads to an approved payment.',
  },
] as const;

function PersonaFlow({story, active, playing, reduced}: {story: typeof stories[number]; active: boolean; playing: boolean; reduced: boolean}) {
  const svg = useRef<SVGSVGElement>(null);
  const positions = [[120,110],[350,110],[350,280],[120,280]];
  useEffect(() => {
    if (active && playing && !reduced) svg.current?.unpauseAnimations();
    else svg.current?.pauseAnimations();
  }, [active, playing, reduced]);
  return <figure className="persona-flow">
    <svg ref={svg} viewBox="0 0 470 400" role="img" aria-label={story.flow}>
      <path className="persona-route" d="M179 110H291M350 172V218M291 280H179"/>
      {!reduced && <circle className="persona-pulse" r="4" fill={story.accent}>
        <animateMotion dur="8s" repeatCount="indefinite" path="M120 110H350V280H120" keyPoints="0;0;.36;.36;.63;.63;1;1" keyTimes="0;.12;.3;.42;.62;.74;.92;1" calcMode="linear"/>
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.04;.96;1" dur="8s" repeatCount="indefinite"/>
      </circle>}
      {story.nodes.map(([id,label],i) => <g key={id} transform={`translate(${positions[i][0]} ${positions[i][1]})`}>
        <LibraryIcon id={id} animated={active} playing={active && playing} reduced={reduced} assetBase="/icon-library" staticBase="/icon-library/svg" x={-62} y={-62} width={124} height={124}/>
        <text x="0" y="88" textAnchor="middle">{label}</text>
      </g>)}
    </svg>
    <figcaption><span>Made for</span>{story.use}</figcaption>
  </figure>;
}

export function PersonaStories() {
  const [api,setApi] = useState<CarouselApi>();
  const [selected,setSelected] = useState(0);
  const [reduced,setReduced] = useState(true);
  const [playing,setPlaying] = useState(true);
  const [visible,setVisible] = useState(false);
  const [foreground,setForeground] = useState(true);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    const focus = () => setForeground(!document.hidden);
    sync();focus();
    media.addEventListener('change',sync);
    document.addEventListener('visibilitychange',focus);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting),{threshold:.1});
    if(section.current) observer.observe(section.current);
    return () => {media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',focus);observer.disconnect()};
  },[]);
  useEffect(() => {
    if(!api)return;
    const sync = () => setSelected(api.selectedScrollSnap());
    sync();api.on('select',sync);api.on('reInit',sync);
    return () => {api.off('select',sync);api.off('reInit',sync)};
  },[api]);

  function go(index:number, instant=false) {api?.scrollTo(Math.max(0,Math.min(stories.length-1,index)),reduced || instant)}
  function onKeyDown(event:KeyboardEvent<HTMLDivElement>) {
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    go(event.key==='Home'?0:event.key==='End'?stories.length-1:selected+(event.key==='ArrowRight'?1:-1),true);
  }

  return <section ref={section} className="persona-stories" id="why" aria-labelledby="persona-title">
    <Carousel setApi={setApi} opts={{align:'start',loop:false,duration:22}} className="persona-carousel" onKeyDownCapture={onKeyDown} aria-label="Stories for builders, designers, and founders">
      <div className="persona-heading">
        <div><p className="launch-eyebrow">FOR PEOPLE WHO BUILD.</p><h2 id="persona-title">Your work.<br/>Made clear.</h2></div>
        <div className="persona-arrows">
          <button type="button" aria-label="Previous persona" disabled={selected===0} onClick={event=>go(selected-1,event.detail===0)}><ArrowLeft size={19}/></button>
          <button type="button" aria-label="Next persona" disabled={selected===stories.length-1} onClick={event=>go(selected+1,event.detail===0)}><ArrowRight size={19}/></button>
        </div>
      </div>
      <CarouselContent className="persona-track">
        {stories.map((story,index) => <CarouselItem key={story.role} className="persona-slide" aria-label={`${index+1} of ${stories.length}: ${story.role}`} aria-hidden={selected!==index}>
          <article className={`persona-card${selected===index?' is-selected':''}`} style={{'--persona-accent':story.accent,'--persona-wash':story.wash} as CSSProperties}>
            <div className="persona-copy">
              <div className="persona-role"><span>{String(index+1).padStart(2,'0')}</span>{story.role}</div>
              <h3>{story.title}</h3><p className="persona-problem">{story.problem}</p><p className="persona-answer">{story.story}</p>
              <p className="persona-outcome">{story.outcome}</p>
            </div>
            <PersonaFlow story={story} active={selected===index} playing={playing&&visible&&foreground} reduced={reduced}/>
          </article>
        </CarouselItem>)}
      </CarouselContent>
      <div className="persona-footer">
        <div className="persona-picker" aria-label="Choose a persona">{stories.map((story,index)=><button type="button" key={story.role} aria-label={`Show ${story.role} story`} aria-pressed={selected===index} onClick={event=>go(index,event.detail===0)}><span className="persona-marker" aria-hidden="true"><i/></span><span>{story.role}</span></button>)}</div>
        <button type="button" className="persona-motion" disabled={reduced} aria-label={reduced?'Reduced motion enabled':playing?'Pause persona animation':'Play persona animation'} onClick={()=>setPlaying(!playing)}>{playing&&!reduced?<Pause size={14}/>:<Play size={14}/>}<span>{reduced?'Still mode':playing?'Pause motion':'Play motion'}</span></button>
      </div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{selected+1} of {stories.length}: {stories[selected].role}</p>
    </Carousel>
  </section>;
}
