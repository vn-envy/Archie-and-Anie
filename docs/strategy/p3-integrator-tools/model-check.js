export const meta = {
  name: 'p3-model-check',
  description: 'Blind-name one batch round of P3 pictures with fresh-context helpers (5 at 64 px, 5 at 32 px), labels hidden',
  phases: [{ title: 'Name', detail: 'each helper names every picture of one size, from the render alone' }],
}

// args: { rounds: [{ round: '1-c1', sizes: { '64': ['/abs/x1.png', ...], '32': [...] } }, ...], helpers: 5 }
// (or a single { round, sizes } for one round)
// The integrator scores the answers against the mapping and the synonym lists afterwards; helpers never see either.
const A = args
const N = A.helpers || 5
const ROUNDS = A.rounds || [{ round: A.round, sizes: A.sizes }]
const SCHEMA = {
  type: 'object',
  properties: {
    answers: {
      type: 'array',
      items: {
        type: 'object',
        properties: { n: { type: 'integer' }, guess: { type: 'string' } },
        required: ['n', 'guess'],
      },
    },
  },
  required: ['answers'],
}

function order(list, k) {
  // A different, fixed order for each helper: rotate by k and reverse every other helper.
  const r = list.map((p, i) => ({ p, i: i + 1 }))
  const rot = r.slice(k % r.length).concat(r.slice(0, k % r.length))
  return k % 2 ? rot.reverse() : rot
}

phase('Name')
const jobs = []
for (const R of ROUNDS) {
  for (const size of Object.keys(R.sizes)) {
    for (let k = 0; k < N; k++) {
      const items = order(R.sizes[size], k * 3 + 1)
      jobs.push({ round: R.round, size, k, items })
    }
  }
}
const results = await parallel(jobs.map(j => () => agent(
`You are helping test whether small pictures can be recognised. You will see ${j.items.length} small pictures, each ${j.size} pixels square.
For each one, open the image with the Read tool at exactly the path given, look at it, and say in a few words what object or thing it shows, the way a person seeing it for the first time would name it. Name the thing, not its colours or style. If you are unsure, give your best single guess.

Strict rules: open only the image paths listed below, one at a time. Do not list, search or open any folder or any other file, do not run commands, and do not use any other tool. Your answer must come from the pictures alone.

Pictures:
${j.items.map(x => `${x.i}. ${x.p}`).join('\n')}

Return one answer per picture number.`,
  { label: `name:${j.round}:${j.size}px:${j.k + 1}`, phase: 'Name', schema: SCHEMA, effort: 'low' })
  .then(r => r && { round: j.round, size: j.size, helper: j.k + 1, order: j.items.map(x => x.i), answers: r.answers })))
return { results: results.filter(Boolean) }
