'use client';
import {useState} from 'react';
import {Accordion,AccordionItem,AccordionTrigger,AccordionContent} from '@/components/ui/accordion';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {questions} from './faq-content';
import './homepage-faq.css';

const topics=[
 {id:'start',label:'Start here',items:['free','set','embed','accuracy']},
 {id:'credits',label:'Credits',items:['pay','recover','expiry']},
 {id:'privacy',label:'Privacy & access',items:['account','privacy','private-repo']},
];

export function HomepageFaq(){
 const [instant,setInstant]=useState(false);
 return <section className="homepage-faq" id="questions" aria-labelledby="faq-title" data-instant={instant} onPointerDownCapture={()=>setInstant(false)} onKeyDownCapture={()=>setInstant(true)}>
  <div className="faq-intro"><p className="launch-eyebrow">A FEW THINGS, UP FRONT.</p><h2 id="faq-title">Good questions.<br/>Clear answers.</h2><img src="/icon-library/svg/light/clarify.svg" width="144" height="144" alt="" loading="lazy"/></div>
  <Tabs defaultValue="start" className="faq-browser">
   <TabsList className="faq-topics" aria-label="Frequently asked question topics">{topics.map(topic=><TabsTrigger key={topic.id} value={topic.id}>{topic.label}</TabsTrigger>)}</TabsList>
   {topics.map(topic=><TabsContent key={topic.id} value={topic.id} className="faq-panel">
    <Accordion type="single" collapsible defaultValue={topic.items[0]} className="faq-accordion">
     {topic.items.map((id,index)=>{const question=questions.find(item=>item.id===id)!;return <AccordionItem key={id} value={id} className="faq-question">
      <AccordionTrigger className="faq-question-trigger"><span className="faq-question-number" aria-hidden="true">0{index+1}</span><span className="faq-question-text">{question.question}</span><span className="faq-toggle" aria-hidden="true"/></AccordionTrigger>
      <AccordionContent className="faq-answer"><p>{question.answer}</p></AccordionContent>
     </AccordionItem>})}
    </Accordion>
   </TabsContent>)}
  </Tabs>
 </section>;
}
