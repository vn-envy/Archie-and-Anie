/** Per-generation spending guard. Count limits (per wallet, per IP, 1,000 a day) bound how many
 *  generations run; nothing bounded what one generation could spend across its repair attempt,
 *  TypeSafe verification, vision transcription and the gpt-5-mini fallback — worked out from the
 *  configured ceilings that was about $0.08, and a failed generation releases the credit, so all
 *  of it is unrecovered spend.
 *
 *  Every model call asks `allow` before it is sent. The call is priced at its worst case — input
 *  estimated from UTF-8 bytes at the uncached peak rate, plus the full output ceiling — and its
 *  output ceiling is shrunk to what the budget still covers. If less than the caller's useful
 *  floor remains, the call is refused. `settle` then records what the provider actually billed.
 *  Calls within one generation are sequential, so no reservation bookkeeping is needed.
 *  The one residual overshoot: a provider tokenising worse than bytes/3 on a single call's input. */
export type Rate={input:number;output:number;per:number};
export type SpendEntry={label:string;costUsd:number;outputTokens:number;maxOutput:number};

export class BudgetExceeded extends Error{
 override name='BudgetExceeded';
 constructor(message:string,readonly spentUsd:number){super(message);}
}

/** Upper bound on tokens for text: English runs ~4 bytes a token, CJK ~3 bytes a character and
 *  about a token each, so bytes/3 over-estimates both without tripling English input cost. */
export const estimateTokens=(...parts:string[])=>Math.ceil(parts.reduce((n,p)=>n+new TextEncoder().encode(p).length,0)/3)+16*parts.length;

export const DEFAULT_BUDGET={usd:0.05,outputTokens:40000};

export class SpendBudget{
 spentUsd=0;outputTokens=0;readonly log:SpendEntry[]=[];
 constructor(readonly capUsd=DEFAULT_BUDGET.usd,readonly capOutputTokens=DEFAULT_BUDGET.outputTokens){}
 /** Output ceiling this call may use (≤ `wanted`), or throws when fewer than `floor` tokens fit. */
 allow(label:string,rate:Rate,inputTokens:number,wanted:number,floor=Math.min(wanted,1000)):number{
  const leftUsd=this.capUsd-this.spentUsd-inputTokens*rate.input/rate.per;
  const byUsd=rate.output>0?Math.floor(leftUsd*rate.per/rate.output):leftUsd>=0?wanted:-1;
  const fit=Math.min(wanted,byUsd,this.capOutputTokens-this.outputTokens);
  if(fit<floor)throw new BudgetExceeded(`Generation stopped at its spending limit before ${label}.`,this.spentUsd);
  return fit;
 }
 settle(label:string,costUsd:number,outputTokens:number,maxOutput=0){this.spentUsd+=costUsd;this.outputTokens+=outputTokens;this.log.push({label,costUsd,outputTokens,maxOutput});}
 get report(){return {capUsd:this.capUsd,spentUsd:+this.spentUsd.toFixed(6),outputTokens:this.outputTokens,calls:this.log.length};}
}

/** `capUsd` is the plan's cap per credit (offer.ai.perCreditUsd), across every attempt of that credit.
 *  GENERATION_BUDGET_USD can only lower it; values outside [0.005, 0.25] are ignored so a typo cannot
 *  silently disable the guard or starve every generation. */
export function budgetFrom(setting:(name:string)=>string,capUsd=DEFAULT_BUDGET.usd){
 const usd=Number(setting('GENERATION_BUDGET_USD')),tokens=Number(setting('GENERATION_BUDGET_OUTPUT_TOKENS'));
 return new SpendBudget(usd>=0.005&&usd<=0.25?Math.min(usd,capUsd):capUsd,tokens>=2000&&tokens<=200000?tokens:DEFAULT_BUDGET.outputTokens);
}
