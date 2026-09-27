import {classifyIcon} from '../architecture/classify-icon.ts';
import type {IconId} from '../architecture/icon-catalog.ts';
import type {Kind} from '../architecture/model.ts';
import {KIND_OF_ROLE,type IrConcept} from './model.ts';

/** Deterministic icon choice for concepts that arrive without one. Well-known product and
 *  infrastructure names map to a role first; everything else goes through the existing lexical
 *  classifier. No model is involved, so the same name always gets the same component. */
const NAMED:[RegExp,IconId,Kind][]=[
 [/\b(postgres(ql)?|mysql|mariadb|mongo(db)?|sqlite|cockroach|dynamo(db)?|cassandra|mssql|sql ?server|oracle db|supabase|planetscale|neon|d1)\b/,'database','database'],
 [/\b(redis|valkey|memcached?|keydb|dragonfly)\b/,'cache','database'],
 [/\b(kafka|rabbitmq|nats|sqs|sns|pub\/?sub|pulsar|kinesis|celery broker|bullmq|queue)\b/,'queue','queue'],
 [/\b(minio|s3|r2|gcs|blob storage|object storage|bucket)\b/,'storage','storage'],
 [/\b(weaviate|qdrant|milvus|pgvector|pinecone|chroma|vector (db|store|database))\b/,'vector_store','database'],
 [/\b(elasticsearch|opensearch|meilisearch|typesense|solr)\b/,'query','database'],
 [/\b(nginx|traefik|envoy|haproxy|caddy|load ?balancer)\b/,'load_balancer','service'],
 [/\b(api gateway|gateway|kong|ingress)\b/,'gateway','service'],
 [/\b(prometheus|otel|opentelemetry|collector|telegraf|fluent(d|bit)?|vector agent)\b/,'collector','service'],
 [/\b(grafana|kibana|dashboard|metabase|superset)\b/,'dashboard','client'],
 [/\b(alertmanager|pagerduty|alerting)\b/,'alert','service'],
 [/\b(keycloak|auth0|oauth|oidc|authelia|authentik|ory|auth|identity|sso)\b/,'security','security'],
 [/\b(vault|secrets? manager)\b/,'encryption','security'],
 [/\b(worker|celery|sidekiq|consumer|job runner)\b/,'worker','service'],
 [/\b(cron|scheduler|beat)\b/,'scheduler','service'],
 [/\b(sandbox|code interpreter|code executor)\b/,'sandbox','service'],
 [/\b(ollama|vllm|llm|openai|anthropic|claude|gpt|model (server|inference)|inference)\b/,'model','external'],
 [/\b(embedding)s?\b/,'embedding','service'],
 [/\b(frontend|web ?app|web ui|ui|spa|next\.?js|react|vue|svelte|browser)\b/,'client','client'],
 [/\b(portal|website|web site|storefront)\b/,'client','client'],
 [/\b(knowledge base|kb|docs search|faq)\b/,'retrieval','database'],
 [/\b(mobile|ios|android)\b/,'mobile','client'],
 [/\b(user|customer|visitor|end user)s?\b/,'customer','external'],
 [/\b(ssrf proxy|squid|proxy)\b/,'gateway','service'],
 [/\b(webhook|trigger|start)\b/,'start','pipeline'],
];

/** `exact` refuses a match followed by a hyphen, for package and image names where
 *  `postgres-meta` or `redis-commander` is a different product from `postgres` or `redis`. */
export function hintFor(text:string,exact=false):{icon:IconId;kind:Kind}|null{
 const low=text.toLowerCase();
 for(const [pattern,icon,kind] of NAMED)if((exact?new RegExp(`${pattern.source}(?!-)`):pattern).test(low))return {icon,kind};
 return null;
}
export function resolveConcept(c:IrConcept,hintText=''):{kind:Kind;icon:IconId}{
 const hint=c.icon?null:hintFor(`${c.label} ${hintText}`);
 const kind=c.kind??(c.role?KIND_OF_ROLE[c.role]:hint?.kind??'service');
 if(c.icon)return {kind,icon:c.icon};
 if(hint)return {kind,icon:hint.icon};
 return {kind,icon:classifyIcon({id:c.id,label:c.label,kind,description:c.description??'',evidence:c.evidence??''})};
}
