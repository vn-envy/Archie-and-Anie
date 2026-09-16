import type {Node} from './model';
import type {IconId} from './icon-catalog';
/** Conservative lexical refinements for explicit component roles. These do not
 * create components or relationships. The editor can override the saved result. */
export function classifyIcon(n:Node):IconId{
 const label=n.label.toLowerCase(),description=n.description.toLowerCase();
 // A procedural macro transforms code; it is not a runtime plugin.
 if(/\b(codegen|compiler|macros?)\b/.test(label))return 'compiler';
 if(/\b(bundler|ci\/cd|build pipeline|deployment pipeline)\b/.test(label))return 'pipeline';
 if(/\bruntime\b/.test(label))return /glue|adapter|binding|implementation/.test(description)?'bridge':'runtime';
 if(/webview/.test(label)&&!/frontend|client|ui\b/.test(label))return 'runtime';
 if(n.icon&&!['client','service','database','storage','external'].includes(n.icon))return n.icon;
 const rules:[RegExp,IconId][]=[
  [/\bdiscovery\b/,'discovery'],[/alertmanager|alert manager|alerting/,'alert'],[/scrap(e|er|ing)|exporter/,'scraper'],
  [/time.series|\btsdb\b/,'timeseries'],[/query engine|promql/,'query'],[/metrics collector|telemetry collector/,'collector'],
  [/\bcache\b/,'cache'],[/\bscheduler\b/,'scheduler'],[/\bworker\b/,'worker'],[/load.balanc/,'load_balancer'],[/\bgateway\b/,'gateway'],
  [/\b(cli|command.line)\b/,'cli'],[/\b(sdk|librar(y|ies)|utils)\b/,'library'],[/\bplugin/,'plugin'],[/\b(adapter|bridge|binding)\b/,'bridge'],
  [/\b(dashboard|admin ui|web ui)\b/,'dashboard'],[/\b(registry|catalog)\b/,'registry'],[/\b(auth|authentication|authorization|permission|identity|firewall)/,'security']
 ];
 for(const [pattern,icon] of rules)if(pattern.test(label))return icon;
 if(/rule manager/.test(label)&&/periodic|interval|schedul/.test(description))return 'scheduler';
 if(/notifier/.test(label)&&/alert/.test(description))return 'alert';
 if(/fanout/.test(label)&&/prox|merg|abstract/.test(description))return 'bridge';
 if(n.icon==='external'&&/library/.test(description))return 'library';
 return n.icon||n.kind;
}
