const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {setup}=require('../studio/player-contract.cjs');
const root=path.resolve(process.argv[2]||'../outputs/github-sync-pilot/refined');let tested=0;
for(const folder of fs.readdirSync(root))for(const name of ['draft-animated.html','after-animated.html']){
 const file=path.join(root,folder,name);if(!fs.existsSync(file))continue;
 const html=fs.readFileSync(file,'utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];assert(script);
 const config=JSON.parse(script.match(/const config=([\s\S]*?);let state;/)[1]);
 const sandbox=setup(config);sandbox.player.dispose();for(const key of ['module','exports','require'])delete sandbox.context[key];
 vm.runInNewContext(script,sandbox.context,{timeout:2000});sandbox.controls.get('next').onclick();assert.equal(sandbox.controls.get('play').textContent,'Play');sandbox.controls.get('restart').onclick();assert.equal(sandbox.controls.get('play').textContent,'Pause');tested++;
}
console.log(JSON.stringify({exportedPresentationsExecuted:tested,controls:'next and restart passed without module closures'}));
