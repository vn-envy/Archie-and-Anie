/** Tier 0: sources that already are graphs become diagrams with no model call, no credit and the
 *  same result every time. Detection is by content, with the file name as a tie-breaker. */
export const FORMATS={archie:'Archie IR',mermaid:'Mermaid flowchart',compose:'docker-compose',n8n:'n8n workflow',dify:'Dify workflow',
 kubernetes:'Kubernetes manifests',terraform:'Terraform configuration',openapi:'OpenAPI description',actions:'GitHub Actions workflow'} as const;
export type Format=keyof typeof FORMATS;

// Kinds that only make sense as Kubernetes objects; `kind:` alone is too common a YAML key.
const K8S=/^kind:\s*["']?(Deployment|StatefulSet|DaemonSet|Job|CronJob|ReplicaSet|Pod|Service|Ingress|ConfigMap|Secret|PersistentVolumeClaim|HorizontalPodAutoscaler|Namespace|ServiceAccount|List)["']?\s*$/m;

export function detectFormat(text:string,filename=''):Format|null{
 const t=text.trimStart(),name=filename.toLowerCase();
 if(/^(---[\s\S]*?---\s*)?(%%.*\n\s*)*(flowchart|graph)\s+(TB|TD|BT|RL|LR)?\b/i.test(t)||name.endsWith('.mmd'))return 'mermaid';
 if(/^(version\s+1\s*\n\s*)?(title\s.*\n\s*)?(concept|rel)\s/m.test(t)&&/^concept\s/m.test(t))return 'archie';
 if(t.startsWith('{')&&/"nodes"\s*:/.test(t)&&/"connections"\s*:/.test(t))return 'n8n';
 if(/^\s*workflow:\s*$/m.test(t)&&/^\s*graph:\s*$/m.test(t)&&(/^\s*app:\s*$/m.test(t)||/^kind:\s*app/m.test(t)))return 'dify';
 // OpenAPI and Swagger declare themselves at the top level, in YAML or JSON.
 if(/^["']?(openapi["']?\s*:\s*["']?3\.|swagger["']?\s*:\s*["']?2)/m.test(t)||t.startsWith('{')&&/^\s{0,4}"(openapi"\s*:\s*"3\.|swagger"\s*:\s*"2)/m.test(t))return 'openapi';
 if(/^apiVersion:\s*\S/m.test(t)&&K8S.test(t))return 'kubernetes';
 // Workflows need top-level jobs and triggers; compose files and Dify exports have neither.
 if(/^jobs:\s*$/m.test(t)&&/^["']?(on|true)["']?:/m.test(t))return 'actions';
 if(/^services:\s*$/m.test(t)||/(^|\/)(docker-)?compose\.ya?ml$/.test(name))return 'compose';
 if(/^(resource|module|data)\s+"[^"\n]+"(\s+"[^"\n]+")?\s*\{/m.test(t)||name.endsWith('.tf'))return 'terraform';
 return null;
}
