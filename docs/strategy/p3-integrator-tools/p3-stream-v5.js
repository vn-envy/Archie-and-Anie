export const meta = {
  name: 'p3-stream',
  description: 'Build one P3 stream to its next milestone on its own branch, review it adversarially through two lenses, then fix',
  phases: [
    { title: 'Build', detail: 'the stream builder, to its milestone' },
    { title: 'Review', detail: 'two adversarial lenses' },
    { title: 'Fix', detail: 'blocking items, re-run checks, commit' },
  ],
}

const S = args
const SP = '/tmp/claude-0/-home-user-Archie-and-Anie/637e614a-5bfe-5856-b671-758feab3ad7c/scratchpad'
const WORK = `${SP}/streams/${S.id}`
const TRAILER = `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01S8FdjdJK92Nemj22m69Ayh`

const COMMON = `Project: Archie & Anie, a diagram and explainer studio (Vinext/Next on Cloudflare Workers). Today is ${S.today}.
P3 ("Explain anything") is on a fast track to go-live: read docs/strategy/p3-fast-track.md first (on
origin/claude/p3-explain-anything). It overrides the plan's calendar: nothing waits for a date, the owner has approved
every owner review due now, and blind naming is a model check run by the integrator. Each gate's own rule still holds.

You work on ${S.label}, in the worktree ${S.wt}, on branch ${S.branch}. Run every command through the credential-stripping
wrapper: ${S.env} '<command>' (it cds into ${S.wt}). Scratch files go under ${WORK}/ only (create it).

Read first: ${S.read}. The integrator log docs/strategy/p3-integrator-log.md on origin/claude/p3-explain-anything holds
calls that bind you: read every entry since your last merge ("git -C ${S.wt} show origin/claude/p3-explain-anything:docs/strategy/p3-integrator-log.md").

Rules for every builder:
${S.rules}
- $0: no model or API calls, mocks only, no credentials, no network. node_modules is already installed (shared):
  never run npm install or npm ci and never change a lockfile; if you need a dependency, stop and report it.
- Never read anything under ${SP}/integrator/. Never check out or read local/p4-heldout or wip/p3-A-freeze.
- This container has 4 CPUs shared with four other builders. Run heavy commands through
  ${SP}/p3-tools/heavy.sh <command> (two machine-wide slots). If a timing-gated check fails, re-run it alone and report
  "uptime" load beside the number. Keep scratch small; delete frame dumps and large renders after use.
- Small, named commits, each message ending with exactly these two lines:
${TRAILER}
${S.pushRule || '- Do not push and do not create tags. The integrator reviews, pushes and tags.'}
- Use they/them for people. Write docs in plain English: short sentences.
`

const BUILD_SCHEMA = {
  type: 'object',
  properties: {
    head: { type: 'string' },
    commits: { type: 'array', items: { type: 'string' } },
    done: { type: 'array', items: { type: 'string' } },
    notDone: { type: 'array', items: { type: 'string' }, description: 'Each item left, and why (a wait, a blocker, time)' },
    checks: { type: 'string', description: 'Every check run, its command and result' },
    milestone: { type: 'string', description: 'Whether the stream is ready for its tag or merge, and which commit' },
    ownerArtifacts: { type: 'array', items: { type: 'string' }, description: 'Absolute paths of anything meant for the owner, one line each' },
    integratorAsks: { type: 'array', items: { type: 'string' }, description: 'Anything only the integrator can do' },
  },
  required: ['head', 'commits', 'done', 'notDone', 'checks', 'milestone'],
}
const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', description: 'true only if nothing blocking was found' },
    blocking: {
      type: 'array',
      items: {
        type: 'object',
        properties: { item: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } },
        required: ['item', 'evidence', 'fix'],
      },
    },
    nonBlocking: { type: 'array', items: { type: 'string' } },
    verified: { type: 'array', items: { type: 'string' }, description: 'What you checked and found sound, with commands' },
  },
  required: ['ok', 'blocking', 'nonBlocking', 'verified'],
}
const FIX_SCHEMA = {
  type: 'object',
  properties: {
    head: { type: 'string' },
    commits: { type: 'array', items: { type: 'string' } },
    fixed: { type: 'array', items: { type: 'string' } },
    notFixed: { type: 'array', items: { type: 'string' }, description: 'Each item not fixed, and why' },
    checks: { type: 'string' },
    milestone: { type: 'string' },
    integratorAsks: { type: 'array', items: { type: 'string' } },
  },
  required: ['head', 'commits', 'fixed', 'notFixed', 'checks', 'milestone'],
}

phase('Build')
const build = await agent(`${COMMON}
YOUR TASK (the stream builder):
${S.scope}

Return the structured report: head commit, commits, what is done, what is not and why, every check you ran with its
result, and whether the milestone is reached.`, { label: `build:${S.id}`, phase: 'Build', schema: BUILD_SCHEMA })
if (!build) throw new Error('builder failed')
log(`${S.id}: built to ${build.head}: ${build.milestone}`)

phase('Review')
const reviews = await parallel(S.lenses.map(l => () => agent(`${COMMON}
YOUR TASK: you are an adversarial reviewer of this stream's latest work, through one lens. Do not commit, push or change
tracked files; probes and scratch go under ${WORK}/review-${l.key}/. Assume the builder's report may be wrong: verify it
yourself, by reading the code and running the checks.

The builder's scope was:
${S.scope}

The builder reported (head ${build.head}):
- done: ${JSON.stringify(build.done)}
- not done: ${JSON.stringify(build.notDone)}
- checks: ${build.checks}
- milestone: ${build.milestone}

Your lens (${l.key}): ${l.prompt}

A blocking item is a defect that breaks a gate, a budget, a plan rule or the milestone's claim, with evidence you
reproduced. Everything else is non-blocking. Return the structured verdict.`, { label: `review:${S.id}:${l.key}`, phase: 'Review', schema: REVIEW_SCHEMA })))

const got = reviews.filter(Boolean)
const blocking = got.flatMap(r => r.blocking)
const nonBlocking = got.flatMap(r => r.nonBlocking)
log(`${S.id}: ${got.length} reviews, ${blocking.length} blocking, ${nonBlocking.length} non-blocking`)

let fix = null
if (blocking.length || nonBlocking.length) {
  phase('Fix')
  fix = await agent(`${COMMON}
YOUR TASK (the fix pass, in the same worktree, after two adversarial reviews of the builder's work at ${build.head}):
1. Fix every blocking item below, each with a check that fails before your fix and passes after.
2. Then fix the cheap non-blocking items (an hour or less in total); list the rest as not fixed, with a reason.
3. Re-run every check the scope names, and commit in small named commits.

The scope was:
${S.scope}

Blocking items:
${JSON.stringify(blocking, null, 1)}

Non-blocking items:
${JSON.stringify(nonBlocking, null, 1)}

Return the structured report.`, { label: `fix:${S.id}`, phase: 'Fix', schema: FIX_SCHEMA })
}
return { build, reviews: got, fix }
