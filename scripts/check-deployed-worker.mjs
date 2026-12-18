import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';

// Use the origin written by deploy.mjs. This step receives no deployment
// secrets and only reads public pages. Never log account data or cookies.
const target = process.argv[2];
if (!['staging', 'production'].includes(target)) throw new Error('Expected staging or production');
const config = JSON.parse(readFileSync(`dist/server/wrangler.${target}.json`, 'utf8'));
const origin = new URL(config.vars.SITE_ORIGIN);
if (origin.protocol !== 'https:') throw new Error('Expected HTTPS');

async function get(route) {
  const response = await fetch(new URL(route, origin), {
    redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 200) throw new Error('Request failed');
  return response;
}

// Allow time for propagation. An older version may return 200 without the
// narration flag. A disabled writer still supports the manual caption editor.
const flags = ['enabled', 'narration', 'plans', 'checkout'];
for (let attempt = 1; attempt <= 5; attempt++) {
  try {
    const home = await get('/');
    if (!/Archie/i.test(await home.text())) throw new Error('Unexpected homepage');
    const account = await (await get('/api/me')).json();
    if (!flags.every(k => typeof account[k] === 'boolean')) throw new Error('Unexpected app version');
    const summary = flags.map(k => `${k}=${account[k]}`).join(', ');
    const level = account.narration ? 'notice' : 'warning';
    console.log(`::${level} title=${target} public settings::${summary}`);
    break;
  } catch {
    if (attempt === 5) {
      console.error(`::error title=${target} verification failed::Deployment completed but the homepage or /api/me did not return the expected release. Verify the live Worker before promoting.`);
      process.exitCode = 1;
    } else {
      await delay(5000);
    }
  }
}
