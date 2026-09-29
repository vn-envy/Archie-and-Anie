import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {detectFormat,importSource} from '../lib/import/index.ts';
import {importMermaid} from '../lib/import/mermaid.ts';
import {importCompose} from '../lib/import/compose.ts';
import {importKubernetes} from '../lib/import/kubernetes.ts';
import {importTerraform} from '../lib/import/terraform.ts';
import {importOpenApi} from '../lib/import/openapi.ts';
import {importActions} from '../lib/import/actions.ts';
import {pickTier0Sources,joinSources,planRepoImport} from '../lib/import/repo.ts';
import {project,parseProject} from '../lib/studio/project.ts';
import {renderSvg} from '../lib/architecture/render.ts';
import {lint} from './benchmark/diagram-lint.ts';

/** Tier 0 importers: real and hand-written sources become valid, deterministic, readable projects
 *  with no model call. Run: node --import tsx scripts/check-import.ts */
let checks=0;const ok=()=>checks++;
const dir='scripts/fixtures/import',read=(f:string)=>readFileSync(`${dir}/${f}`,'utf8');
const expected:Record<string,string>={'support.mmd':'mermaid','lead-agent.workflow.json':'n8n','n8n-starter.workflow.json':'n8n'};
// Format by fixture suffix; files not listed or suffixed are Dify exports.
const infer=(f:string)=>expected[f]??(/\.k8s\.ya?ml$/.test(f)?'kubernetes':/\.tf$/.test(f)?'terraform':/\.(openapi|swagger)\.(ya?ml|json)$/.test(f)?'openapi':/\.workflow\.ya?ml$/.test(f)?'actions':f.includes('compose')?'compose':'dify');
const rows:string[]=[];
for(const file of readdirSync(dir).filter(f=>f!=='README.md')){
 const text=read(file),want=infer(file);
 assert.equal(detectFormat(text,file),want,`${file} detected`);
 const started=performance.now(),result=importSource(text,file);
 const a=result.architecture;
 const svg=renderSvg(a,{animated:true}),ms=performance.now()-started;
 // Held for the formats added with this gate; the Dify stack's render (≈1.7 s, 44 connections) predates it.
 if(['kubernetes','terraform','openapi','actions'].includes(want))assert(ms<1000,`${file} imports and renders under 1 s (${ms.toFixed(0)} ms)`);
 assert.equal(result.format,want);
 assert.deepEqual(importSource(text,file),result,`${file} is deterministic`);
 assert.equal(renderSvg(importSource(text,file).architecture,{animated:true}),svg,`${file} renders a byte-identical SVG on re-import`);
 const p=project(a);assert.deepEqual(parseProject(JSON.stringify(p)),p,`${file} is a valid project`);
 assert(!/NaN|Infinity|undefined/.test(svg),`${file} renders cleanly`);
 const r=lint(a);assert.equal(r.corners,0,`${file} has no false junctions`);assert.equal(r.fallbacks,0,`${file} routes every connection`);
 const toured=new Set(a.flows.flatMap(f=>f.edgeIds));
 assert(toured.size===a.edges.length||a.notes.some(n=>n.startsWith('Shown only in the full view:')),`${file} tours or discloses every connection`);
 for(const n of a.nodes)assert(n.evidence.length>0,`${file} ${n.id} quotes its source`);
 rows.push(`${file}: ${result.format}, ${a.nodes.length} components, ${a.edges.length} connections, ${ms.toFixed(0)} ms import+render`);
 ok();
}
// Mermaid: shapes set roles, labels survive, chains and & expand, subgraphs nest two levels.
const support=importSource(read('support.mmd')).architecture;
const node=(id:string)=>support.nodes.find(n=>n.id===id)!;
assert.equal(node('db').kind,'database');assert.equal(node('classify').icon,'decision');assert.equal(node('user').label,'Customer');
assert.equal(support.edges.find(e=>e.source==='user')!.label,'opens ticket');
assert.equal(support.edges.find(e=>e.source==='classify'&&e.target==='pager')!.label,'yes');
assert.equal(support.edges.filter(e=>e.target==='agent').length,2,'& fans in');
assert.equal(support.edges.find(e=>e.target==='db'&&e.source==='api')!.kind,'storage','writes to a database shape');
assert.equal(support.edges.find(e=>e.target==='kb')!.kind,'dependency','dotted link');
assert.deepEqual(support.boundaries.map(b=>[b.label,b.parent]),[['Intake',''],['Automated checks','g_intake']]);
assert.equal(importMermaid('flowchart LR\n  A --> B --> C').ir.relations.length,2,'chains');
for(const [bad,line] of [['flowchart LR\n  A --> B\n  subgraph x\n  A --> C',0],['flowchart LR\n  A --> B\n  end',3],['sequenceDiagram\n  A->>B: hi',1],['flowchart LR\n  A{{broken --> B',2]] as const)
 assert.throws(()=>importMermaid(bad),(e:unknown)=>e instanceof Error&&(!line||e.message.startsWith(`Line ${line}:`)),bad);
ok();
// docker-compose: only declared facts become connections.
const dify=importSource(read('dify.compose.yaml')).architecture;
const edge=(a:typeof dify,from:string,to:string)=>a.edges.find(e=>e.source===from&&e.target===to);
assert(edge(dify,'api','db_postgres'),'depends_on is kept');assert(edge(dify,'outside_traffic','nginx')?.label.startsWith('port'),'published ports');
assert(dify.notes.some(n=>n.startsWith('Optional services behind compose profiles are not drawn: ')&&n.includes('weaviate')),'optional vector stores are named, not drawn');
assert(dify.nodes.some(n=>n.id==='db_postgres'),'the optional service core depends on is kept');
const supa=importSource(read('supabase.compose.yml')).architecture;
assert.equal(supa.nodes.find(n=>n.id==='meta')!.kind,'service','postgres-meta is not a database');
const env=importCompose('services:\n  web:\n    image: node:22\n    environment:\n      DATABASE_URL: postgres://u:p@db:5432/app\n      CACHE_HOST: cache\n  db:\n    image: postgres:16\n  cache:\n    image: redis:7\n').ir;
assert.deepEqual(env.relations.map(r=>[r.from,r.to,r.type,r.label]),[['web','db','request','database'],['web','cache','request','cache']]);
// Billion laughs: nested aliases must be refused, not expanded.
const laughs=['a: &a [x,x,x,x,x,x,x,x,x,x]',...'bcdefgh'.split('').map((k,i)=>`${k}: &${k} [${Array(10).fill('*'+'abcdefgh'[i]).join(',')}]`),'services:\n  web:\n    image: nginx\n    environment: *h'].join('\n');
assert.throws(()=>importCompose(laughs),/alias/i,'alias expansion is bounded');
ok();
// n8n: branch labels, and AI sub-nodes drawn from the agent to what it uses.
const lead=importSource(read('lead-agent.workflow.json')).architecture;
assert.deepEqual(lead.edges.filter(e=>e.source==='is_qualified').map(e=>e.label),['true','false']);
assert(edge(lead,'qualify_lead','openai_chat_model')?.label==='uses model','agent depends on its model');
assert(edge(lead,'qualify_lead','crm_lookup'),'agent uses its tool');
assert(!lead.nodes.some(n=>n.label==='Note'),'sticky notes are not components');
ok();
// Dify: branches, parallel code and iteration containers.
const branch=importSource(read('dify.conditional_parallel_code_execution_workflow.yml')).architecture;
assert(branch.nodes.some(n=>n.icon==='decision'));
const iter=importSource(read('dify.iteration_flatten_output_enabled_workflow.yml')).architecture;
assert.equal(iter.boundaries.length,1,'iteration children are grouped');
ok();
// Kubernetes: selectors, backends, config, claims, autoscalers, DNS names and namespaces.
const guestbook=importSource(read('guestbook.k8s.yaml')).architecture;
assert(edge(guestbook,'frontend_svc','frontend')?.label==='routes to','Service selector reaches its Deployment');
assert(edge(guestbook,'redis_master_svc','redis_master'),'selector on labels, not names');
assert(edge(guestbook,'outside_traffic','frontend_svc'),'a NodePort Service receives outside traffic');
const boutique=importSource(read('microservices-demo.k8s.yaml')).architecture;
assert(edge(boutique,'checkoutservice','paymentservice')?.label==='payment','svc:port in env is a call');
assert(edge(boutique,'frontend_external','frontend'),'LoadBalancer Service stays and routes');
assert(boutique.nodes.length<=15&&boutique.notes.some(n=>n.startsWith('Services that front a single workload')),'crowded manifests fold one-to-one Services');
const accounts=importSource(read('bank-of-anthos-accounts-db.k8s.yaml'));
assert(edge(accounts.architecture,'accounts_db','accounts_db_config')?.label==='reads config','envFrom reaches its ConfigMap');
assert(accounts.warnings.some(w=>w.includes('ConfigMap environment-config')),'missing ConfigMaps are named, not invented');
const shop=importKubernetes(`apiVersion: v1
kind: Namespace
metadata:
  name: shop
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: shop
spec:
  template:
    metadata:
      labels: {app: api}
    spec:
      containers:
      - name: api
        image: example/api:1
        env:
        - name: ORDERS_URL
          value: http://orders.shop.svc.cluster.local:8080/v1
        - name: DB_PASSWORD
          valueFrom: {secretKeyRef: {name: db, key: password}}
      volumes:
      - name: data
        persistentVolumeClaim: {claimName: uploads}
---
apiVersion: apps/v1
kind: StatefulSet
metadata: {name: orders-db, namespace: shop}
spec:
  template:
    metadata: {labels: {app: orders}}
    spec: {containers: [{name: pg, image: postgres:16}]}
  volumeClaimTemplates:
  - metadata: {name: pgdata}
---
apiVersion: v1
kind: Service
metadata: {name: api, namespace: shop}
spec: {selector: {app: api}, ports: [{port: 80}]}
---
apiVersion: v1
kind: Service
metadata: {name: orders, namespace: shop}
spec: {selector: {app: orders}, ports: [{port: 8080}]}
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: {name: web, namespace: shop}
spec:
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend: {service: {name: api, port: {number: 80}}}
---
apiVersion: v1
kind: Secret
metadata: {name: db, namespace: shop}
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: uploads, namespace: shop}
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: {name: api, namespace: shop}
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: api}
`).ir;
const rel=(ir:typeof shop,from:string,to:string)=>ir.relations.find(r=>r.from===from&&r.to===to);
assert.equal(rel(shop,'web','api_svc')?.label,'shop.example.com/api','Ingress backend reaches its Service');
assert.equal(rel(shop,'api','orders')?.type,'request','cluster DNS name in env is a call');
assert.equal(rel(shop,'api','db')?.label,'reads secret');assert.equal(rel(shop,'api','uploads')?.type,'write','claims store data');
assert.equal(rel(shop,'api_2','api')?.label,'scales','autoscaler scales its target');
assert(rel(shop,'orders_db','orders_db_pgdata'),'volume claim templates are storage');
assert.deepEqual(shop.groups.map(g=>g.label),['shop namespace'],'namespaces are groups');
assert.throws(()=>importKubernetes('apiVersion: rbac.authorization.k8s.io/v1\nkind: ClusterRole\nmetadata:\n  name: x\n'),/No workloads/,'RBAC alone is refused');
assert.throws(()=>importKubernetes('apiVersion: v1\nkind: Service\nmetadata:\n  name: [unclosed\n'),/Line/,'broken YAML names a line');
ok();
// Terraform: references, modules, locals, depends_on and networks.
const rds=importSource(read('rds-complete-postgres.main.tf')).architecture;
assert(edge(rds,'db','security_group')?.label==='vpc security group ids','module output reference is an edge');
assert(edge(rds,'db_automated_backups_replication','kms'),'cross-module reference');
assert.deepEqual(rds.boundaries.map(b=>[b.label,b.nodeIds.length]),[['VPC network',4]],'components wired to a VPC are grouped');
assert.equal(rds.nodes.find(n=>n.id==='db')!.kind,'database');
const gw=importSource(read('apigateway-v2-complete-http.main.tf')).architecture;
assert(edge(gw,'api_gateway','lambda_function'),'module → module');assert(edge(gw,'this_s3_object','s3_bucket')?.label==='bucket','resource → module');
assert(!gw.nodes.some(n=>/tls_|null_resource|local_file/.test(n.description)),'helper resources are not components');
const tf=importTerraform(`# queue and worker
locals {
  queue_arn = aws_sqs_queue.jobs.arn
}
resource "aws_sqs_queue" "jobs" {
  name = "jobs"
}
resource "aws_s3_bucket" "uploads" {
  bucket = "uploads-\${var.env}" // not a reference: aws_s3_bucket.fake.id
  tags   = { note = "aws_sqs_queue.jobs.arn in a string" }
}
resource "aws_lambda_function" "worker" {
  function_name = "worker"
  environment {
    variables = { BUCKET = aws_s3_bucket.uploads.id }
  }
  depends_on = [aws_sqs_queue.jobs]
}
resource "aws_lambda_event_source_mapping" "feed" {
  event_source_arn = local.queue_arn
  function_name    = aws_lambda_function.worker.arn
}
variable "env" { type = string }
output "queue" { value = aws_sqs_queue.jobs.url }
`).ir;
assert.equal(rel(tf,'worker_lambda_function','jobs_sqs_queue')?.label,'depends on','depends_on is an edge');
assert(rel(tf,'worker_lambda_function','uploads_s3_bucket'),'nested block reference');
assert(rel(tf,'feed_lambda_event_source_mapping','jobs_sqs_queue'),'references through locals are followed');
assert.equal(tf.concepts.find(c=>c.id==='jobs_sqs_queue')!.kind,'queue');assert.equal(tf.concepts.length,4,'variables and outputs are not components');
assert(!rel(tf,'uploads_s3_bucket','jobs_sqs_queue'),'strings and comments are not references');
assert.throws(()=>importTerraform('resource "aws_s3_bucket" "x" {\n  bucket = "a"\n'),/Line 1: the resource block is not closed/);
assert.throws(()=>importTerraform('foo = 1\n'),/Line 1: expected/);
assert.throws(()=>importTerraform('resource "random_id" "x" {}\n'),/only helper resources/);
ok();
// OpenAPI: tag groups, schemes, schemas, callbacks, webhooks; never more than fifteen components.
const pet=importSource(read('swagger-petstore.openapi.yaml')).architecture;
assert.deepEqual(pet.nodes.filter(n=>n.id.endsWith('_endpoints')).map(n=>n.label),['Pet','Store','User'],'tags are components');
assert(edge(pet,'pet_endpoints','petstore_auth_auth')?.label==='oauth2','security scheme');
assert(edge(pet,'pet_endpoints','pet_schema')?.label==='accepts and returns','request and response schema');
assert(pet.nodes.length<=15);
const v2=importSource(read('petstore-expanded.swagger.json')).architecture;
assert(v2.nodes.some(n=>n.label==='/pets endpoints'),'untagged operations group by first path segment');
assert(edge(v2,'pets_endpoints','newpet_schema')?.label==='accepts','Swagger 2 body parameter');
assert(edge(importSource(read('callback-example.openapi.yaml')).architecture,'streams_endpoints','callback_receivers')?.kind==='event','callbacks are events');
const many=importOpenApi(JSON.stringify({openapi:'3.1.0',info:{title:'Big'},
 paths:Object.fromEntries(Array.from({length:30},(_,i)=>[`/r${i}`,{get:{tags:[`t${i%20}`],responses:{200:{description:'ok',content:{'application/json':{schema:{$ref:`#/components/schemas/S${i}`}}}}}}}])),
 webhooks:{created:{post:{requestBody:{content:{'application/json':{schema:{$ref:'#/components/schemas/S0'}}}}}}},
 components:{schemas:Object.fromEntries(Array.from({length:30},(_,i)=>[`S${i}`,{type:'object'}]))}},null,1)).ir;
assert(many.concepts.length<=15,`OpenAPI stays within fifteen components (${many.concepts.length})`);
assert(many.concepts.some(c=>c.label==='Other endpoints')&&many.notes.some(n=>n.startsWith('Also exchanged, not drawn: ')),'small groups and extra schemas are folded and named');
assert(many.relations.some(r=>r.type==='event'&&r.label==='created'),'webhooks are events');
assert.throws(()=>importOpenApi('openapi: 3.0.0\ninfo: {title: x}\n'),/no paths/);
assert.throws(()=>importOpenApi('swagger: "1.2"\npaths: {}\n'),/Only OpenAPI 3/);
ok();
// GitHub Actions: jobs, needs, triggers, environments, notable steps, reusable workflows.
const vite=importSource(read('vite-ci.workflow.yml')).architecture;
assert(edge(vite,'changed','test')&&edge(vite,'test','test_passed')&&edge(vite,'test','test_failed'),'needs are edges');
assert(edge(vite,'triggers','changed')&&edge(vite,'triggers','lint')&&!edge(vite,'triggers','test'),'triggers start jobs that need nothing');
const ecs=importSource(read('starter-aws-ecs.workflow.yml')).architecture;
assert(edge(ecs,'deploy','production_environment')&&edge(ecs,'deploy','amazon_ecs')&&edge(ecs,'deploy','amazon_ecr'),'environment and cloud deploy steps');
const reuse=importActions('name: Release\non:\n  push:\n    tags: ["v*"]\njobs:\n  build:\n    uses: ./.github/workflows/build.yml\n  publish:\n    needs: [build]\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: npm publish\n  remote:\n    uses: octo/shared/.github/workflows/scan.yml@v1\n').ir;
assert(rel(reuse,'build','build_yml_workflow')&&rel(reuse,'remote','octo_shared')&&rel(reuse,'publish','npm_registry'),'reusable workflows and publish steps');
assert.equal(rel(reuse,'build','publish')?.type,'sequence');
assert.throws(()=>importActions('name: x\non: push\n'),/No jobs/);
ok();
// Repository import: which tier 0 source a tree offers, in priority order, without GitHub.
const pick=(paths:string[])=>pickTier0Sources(paths.map(path=>({path,type:'blob',size:1000}))).map(p=>`${p.format}:${p.paths.join('+')}`);
assert.deepEqual(pick(['README.md','docker-compose.yml','k8s/api.yaml','.github/workflows/ci.yml']),['compose:docker-compose.yml','kubernetes:k8s/api.yaml','actions:.github/workflows/ci.yml']);
assert.equal(pick(['docs/architecture.archie','diagrams/architecture.archie','arch.mmd'])[0],'archie:diagrams/architecture.archie','docs trees are skipped; Archie IR first');
assert.deepEqual(pick(['kubernetes-manifests/b.yaml','kubernetes-manifests/a.yaml','release/kubernetes-manifests.yaml','helm-chart/templates/a.yaml','kustomize/kustomization.yaml']),['kubernetes:kubernetes-manifests/a.yaml+kubernetes-manifests/b.yaml','kubernetes:release/kubernetes-manifests.yaml'],'manifest directories join files; Helm templates are skipped');
assert.deepEqual(pick(['main.tf','variables.tf','modules/x/main.tf','examples/a/main.tf']),['terraform:main.tf+variables.tf'],'root Terraform files are joined');
assert.deepEqual(pick(['infra/prod/main.tf','api/openapi.yaml','node_modules/x/swagger.json']),['terraform:infra/prod/main.tf','openapi:api/openapi.yaml']);
assert.deepEqual(pick(['.github/workflows/ci.yml','.github/workflows/deploy.yml','.github/workflows/lint.yml']),['actions:.github/workflows/deploy.yml'],'deploy workflows first');
assert.deepEqual(pick(['README.md','src/index.ts']),[],'no tier 0 source falls back to README');
assert.equal(pickTier0Sources([{path:'k8s/huge.yaml',type:'blob',size:300000}]).length,0,'oversized files are not fetched');
// A repository root is read from its architecture.md or README; a CI workflow or compose file never replaces that read.
const plan=(paths:string[])=>{const p=planRepoImport(paths.map(path=>({path,type:'blob',size:1000})));return {explicit:p.explicit.map(x=>x.label),alternatives:p.alternatives.map(x=>x.label)};};
assert.deepEqual(plan(['README.md','.github/workflows/ci.yml','docker-compose.yml']),{explicit:[],alternatives:['docker-compose.yml','.github/workflows/ci.yml']},'workflow and compose files are offered, not drawn in place of the README');
assert.deepEqual(plan(['README.md','architecture.archie','.github/workflows/ci.yml']).explicit,['architecture.archie'],'an Archie IR file is the architecture');
assert.deepEqual(plan(['README.md','diagrams/architecture.mmd','flow.mmd']).explicit,['diagrams/architecture.mmd'],'Mermaid named architecture is the architecture');
assert.deepEqual(plan(['README.md','flow.mmd']).explicit,[],'other Mermaid is only an alternative');
const joined=joinSources('kubernetes',[{path:'k8s/a.yaml',text:read('guestbook.k8s.yaml')},{path:'k8s/b.yaml',text:read('bank-of-anthos-accounts-db.k8s.yaml')}]);
assert.equal(importSource(joined,'k8s/').architecture.nodes.length,guestbook.nodes.length+accounts.architecture.nodes.length,'joined manifests import as one');
assert.equal(importSource(joinSources('terraform',[{path:'a.tf',text:read('rds-complete-postgres.main.tf')},{path:'b.tf',text:'resource "aws_sqs_queue" "q" {\n  kms_master_key_id = module.kms.key_arn\n}\n'}]),'infra/').format,'terraform');
ok();
// Detection refuses prose and unknown formats rather than guessing.
assert.equal(detectFormat('apiVersion: v1\nkind: Config\nclusters: []\n'),null,'kubeconfig is not manifests');
assert.equal(detectFormat('name: x\non: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n'),'actions');
assert.equal(detectFormat('services:\n  web:\n    image: nginx\n'),'compose');
assert.equal(detectFormat('{\n  "swagger": "2.0",\n  "paths": {}\n}'),'openapi');
assert.equal(detectFormat('# Architecture\nThe API calls the database.'),null);
assert.throws(()=>importSource('# Architecture\nThe API calls the database.'));
assert.throws(()=>importSource('x'.repeat(200001)));
ok();
console.log(rows.join('\n'));
console.log(`Import checks passed: ${checks}.`);
