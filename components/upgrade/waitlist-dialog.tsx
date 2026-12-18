'use client';

import {useId, useRef, useState, type FormEvent} from 'react';
import {ArrowRight, Check, LoaderCircle, Mail} from 'lucide-react';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '@/components/ui/dialog';
import {CoffeeCup} from '@/components/marketing/coffee-cups';
import {intents, type Intent} from '@/lib/commerce/features';
import {tiers, type Interval, type PaidTier} from '@/lib/commerce/offer';
import './waitlist.css';

export type WaitlistRequest = {
  tier: PaidTier;
  interval: Interval | null;
  intent: Intent;
  source: 'pricing' | 'account' | 'studio';
};

type Props = {
  request: WaitlistRequest;
  initialEmail?: string | null;
  dark: boolean;
  onSignIn?: () => void;
  onClose: () => void;
};

export function WaitlistDialog({request, initialEmail, dark, onSignIn, onClose}: Props) {
  const [email, setEmail] = useState(initialEmail ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'joined'>('idle');
  const [error, setError] = useState('');
  const id = useId();
  const trigger = useRef<HTMLElement | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const {tier, intent, interval} = request;
  const plan = tiers[tier].name;
  const feature = intents[intent];
  const joined = status === 'joined';
  const saving = status === 'saving';

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== 'idle') return;
    setStatus('saving');
    setError('');
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({...request, email: email.trim()}),
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok && (await response.json() as {ok?: boolean}).ok === true) {
        setStatus('joined');
        return;
      }
      setError(response.status === 400 ? 'Check your email address and try again.'
        : response.status === 409 ? 'Plans are available now. Refresh to see the latest options.'
        : response.status === 429 ? 'Too many attempts. Please try again in a few minutes.'
        : 'We couldn’t save your spot. Please try again.');
    } catch {
      setError('We couldn’t confirm your signup. Check your connection and try again.');
    }
    setStatus('idle');
  }

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="upg waitlist-dialog" data-theme={dark ? 'dark' : 'light'}
      onOpenAutoFocus={event => {
        trigger.current = document.activeElement as HTMLElement | null;
        if (matchMedia('(pointer: coarse)').matches) {
          event.preventDefault();
          title.current?.focus();
        }
      }}
      onCloseAutoFocus={event => {
        if (trigger.current?.isConnected) {
          event.preventDefault();
          trigger.current.focus({preventScroll: true});
        }
      }}>
      <div className="waitlist-art" aria-hidden="true">
        <CoffeeCup tier={tier} size={116}/>
        <span>{joined ? <Check size={18}/> : <Mail size={17}/>}</span>
      </div>
      <div className="waitlist-body">
        <div className="waitlist-kicker">{plan} <span>·</span> {interval ? interval === 'year' ? 'Annual' : 'Monthly' : feature.eyebrow}</div>
        <DialogTitle ref={title} tabIndex={-1} className="upg-title">
          {joined ? 'You’re on the list' : intent === 'plan' ? <>Get notified when <em>{plan}</em> opens</> : feature.title}
        </DialogTitle>
        <DialogDescription className="upg-lede" role={joined ? 'status' : undefined}>
          {joined ? <>We’ll email <strong>{email.trim()}</strong> when {plan} opens.</>
            : intent === 'plan' ? tier === 'latte'
              ? <>Edit every detail, open {tiers.latte.parallel} diagrams at once and export without the badge.</>
              : <>Get everything in Latte, plus {tiers.affogato.parallel} tabs and {tiers.affogato.credits} AI diagrams a month.</>
            : intent === 'credits' ? <>{plan} includes {tiers[tier].credits} AI diagrams a month. Unused credits carry over for one month.</>
            : feature.body}
        </DialogDescription>
        {joined ? <button type="button" className="waitlist-submit" autoFocus onClick={onClose}>Done</button>
          : <form onSubmit={join} aria-busy={saving}>
            <label htmlFor={id}>Email address</label>
            <input id={id} type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254}
              readOnly={saving} value={email} onChange={event => {setEmail(event.target.value); setError('');}}
              aria-invalid={error ? true : undefined} aria-describedby={error ? id+'-error' : id+'-note'}/>
            {error && <p id={id+'-error'} role="alert">{error}</p>}
            <button className="waitlist-submit" type="submit" disabled={saving}>
              {saving ? <>Joining… <LoaderCircle className="upg-spin" size={17}/></> : <>Join the waitlist <ArrowRight size={17}/></>}
            </button>
            <p id={id+'-note'}>One launch email. No payment required. <a href="/privacy#waitlist" target="_blank" rel="noopener">Privacy</a></p>
            {onSignIn && <p>Already subscribed? <button type="button" className="waitlist-signin" disabled={saving} onClick={onSignIn}>Sign in</button></p>}
          </form>}
      </div>
    </DialogContent>
  </Dialog>;
}
