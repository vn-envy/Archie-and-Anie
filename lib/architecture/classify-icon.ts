import type {Node} from './model';
import type {IconId} from './icon-catalog';
/** Conservative lexical refinements for explicit component roles. These do not
 * create components or relationships. The editor can override the saved result. */
export function classifyIcon(n:Node):IconId{
 const label=n.label.toLowerCase(),description=n.description.toLowerCase();
 if(n.icon==='learn'&&/\b(student|students|classroom|school class|student class)\b/.test(label)&&!/\b(model|neural|machine|training data)\b/.test(label))return 'team';
 // Subject-specific choices outrank software keywords (e.g. a carbon sink or field observation).
 if(n.icon&&!['client','service','database','storage','external','plugin','runtime','scraper'].includes(n.icon))return n.icon;
 // A procedural macro transforms code; it is not a runtime plugin.
 if(/\b(codegen|compiler|macros?)\b/.test(label))return 'compiler';
 if(/\b(bundler|ci\/cd|build pipeline|deployment pipeline)\b/.test(label))return 'pipeline';
 if(/\bruntime\b/.test(label))return /glue|adapter|binding|implementation/.test(description)?'bridge':'runtime';
 if(/webview/.test(label)&&!/frontend|client|ui\b/.test(label))return 'runtime';
 if(/exporter/.test(label)&&/send|forward|destination|downstream|export\w*\s+to/.test(description))return 'sink';
 if(n.icon&&!['client','service','database','storage','external'].includes(n.icon))return n.icon;
 if(n.kind==='client'){
  const uxRules:[RegExp,IconId][]=[
   [/\b(camera capture|camera input|live camera)\b/,'camera_input'],[/\b(remote control|remote controller)\b/,'remote_control'],
   [/\b(wearable|smartwatch|watch interface)\b/,'wearable'],[/\b(spoken response|audio output|voice playback)\b/,'audio_output'],
   [/\b(mobile app|mobile interface|phone interface)\b/,'mobile'],
   [/\b(filter controls?|filter results?|sort results?)\b/,'filter'],[/\b(compare options?|product comparison)\b/,'compare'],
   [/\b(detail preview|item preview)\b/,'preview'],[/\b(file upload|upload form|dropzone)\b/,'upload'],
   [/\b(content editor|text editor|document editor)\b/,'editor'],[/\bcheckout\b/,'checkout'],[/\bempty state\b/,'empty'],
   [/\b(attach context|context attachment)\b/,'attach'],[/\b(voice input|microphone input)\b/,'voice'],
   [/\bmultimodal input\b/,'multimodal'],[/\b(streaming response|streaming answer)\b/,'stream'],
   [/\b(source citation|citation display)\b/,'citation'],[/\b(review changes|diff viewer)\b/,'diff'],[/\b(undo|restore previous)\b/,'undo'],
  ];for(const [pattern,icon] of uxRules)if(pattern.test(label))return icon;
 }
 if(n.kind==='pipeline'&&/\bagent handoff\b/.test(label))return 'handoff';
 if(n.kind==='pipeline'&&/\b(stop request|cancel task)\b/.test(label))return 'cancel';
 const rules:[RegExp,IconId][]=[
  [/\bdiscovery\b/,'discovery'],[/alertmanager|alert manager|alerting/,'alert'],[/scrap(e|er|ing)|exporter/,'scraper'],
  [/time.series|\btsdb\b/,'timeseries'],[/query engine|promql/,'query'],[/metrics collector|telemetry collector/,'collector'],
  [/\bcache\b/,'cache'],[/\bscheduler\b/,'scheduler'],[/\bworker\b/,'worker'],[/load.balanc/,'load_balancer'],[/\bgateway\b/,'gateway'],
  [/\b(cli|command.line)\b/,'cli'],[/\b(sdk|librar(y|ies)|utils)\b|driver/,'library'],[/\bplugin/,'plugin'],[/\b(adapter|bridge|binding)\b/,'bridge'],
  // Library internals repeat far more than infrastructure does: a codec reshapes data on the wire
  // and an aggregator joins branches. Both have exact catalogue meanings, so name them.
  [/codec|encoder|decoder|serialis|serializ/,'transform'],[/aggregat/,'merge'],
  [/\bsinks?\b|\begress\b/,'sink'],[/health.?check|liveness|readiness|\bprobe\b/,'probe'],
  [/\bschema\b/,'schema'],[/\bingest|\breceivers?\b/,'ingest'],[/compositor|window manager|layout manager/,'compositor'],
  [/\b(dashboard|admin ui|web ui)\b/,'dashboard'],[/\b(registry|catalog)\b/,'registry'],[/\b(auth|authentication|authorization|permission|identity|firewall)/,'security']
 ];
 for(const [pattern,icon] of rules)if(pattern.test(label))return icon;
 if(/rule manager/.test(label)&&/periodic|interval|schedul/.test(description))return 'scheduler';
 if(/notifier/.test(label)&&/alert/.test(description))return 'alert';
 if(/fan.?out|broadcast/.test(label)&&!/prox|merg|abstract/.test(description))return 'fanout';
 if(/fanout/.test(label)&&/prox|merg|abstract/.test(description))return 'bridge';
 if(/data model|record type|value type/.test(description))return 'schema';
 if(/layout manager|window manager|compositor|arranges panes/.test(description))return 'compositor';
 if(/\bbuilder\b|assembler/.test(label)&&/wire|assembl|construct|topology|startup/.test(description))return 'builder';
 if(n.icon==='external'&&/library/.test(description))return 'library';
 return n.icon||n.kind;
}
