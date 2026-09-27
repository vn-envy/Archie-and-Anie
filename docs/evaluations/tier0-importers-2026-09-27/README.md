# Tier 0 importers: Kubernetes, Terraform, OpenAPI, GitHub Actions (27 September 2026)

Roadmap G1.2, second batch. Four more sources that already are graphs now become diagrams in the browser, with no model call, no credit, and the same output every time. The GitHub import finds them in a repository before it falls back to architecture.md or README.

## Formats

| Format | Importer | What becomes a component | What becomes a connection |
| --- | --- | --- | --- |
| Kubernetes manifests (multi-document YAML, `List`) | `lib/import/kubernetes.ts` | Deployment, StatefulSet, DaemonSet, Job, CronJob, ReplicaSet, Pod, Service, Ingress, ConfigMap, Secret, PersistentVolumeClaim, HorizontalPodAutoscaler, volume claim templates; namespaces become groups | Service selector → workloads with matching template labels; Ingress backend → Service; envFrom, env `valueFrom` and volumes → ConfigMap, Secret or claim; HPA `scaleTargetRef`; env and loaded ConfigMap values naming a Service (`svc:port`, `http://svc`, `svc.ns.svc.cluster.local`); outside traffic → LoadBalancer or NodePort Services and Ingresses |
| Terraform (HCL) | `lib/import/terraform.ts` | `resource`, `module` and known `data` blocks, with roles and domains for common AWS, GCP, Azure and Cloudflare types; module roles come from the registry source (`terraform-aws-modules/rds/aws` → database) | References `type.name.attr`, `module.x.out` and `data.t.n` (in strings, nested blocks and one to three steps through `locals`), and `depends_on`, labelled with the attribute they set; components wired to a VPC or subnet are grouped |
| OpenAPI 3.x and Swagger 2.0 (YAML or JSON) | `lib/import/openapi.ts` | API clients, the API, one component per tag (or first path segment when untagged), security schemes, request and response schemas, callback and webhook receivers; at most 15 | Clients → API (server host), API → tag group, group → scheme it requires, group → schema it accepts or returns, callbacks and webhooks as events |
| GitHub Actions workflow | `lib/import/actions.ts` | Triggers, jobs, environments, reusable workflows (local and remote), and destinations of notable steps (AWS, Google Cloud, Azure, container registries, Cloudflare, Pages, releases, PyPI, npm, artifacts, Codecov, `kubectl`/`helm`, `terraform apply`) | `needs` (in order), triggers → jobs that need nothing, job → environment, job → destination |

Detection is content first (`lib/import/detect.ts`): OpenAPI by its `openapi: 3.` or `swagger: 2` key, Kubernetes by `apiVersion:` plus a Kubernetes `kind:`, Actions by top-level `jobs:` and `on:`, Terraform by a labelled `resource`, `module` or `data` block or a `.tf` name. Every existing fixture still detects as before, and a kubeconfig (`kind: Config`) is not taken for manifests.

## Fixtures

All copied unmodified on 27 September 2026 from the default branch (the GitHub API was blocked in the sandbox, so no commit SHA was recorded). Licences are listed in `scripts/fixtures/import/README.md`.

| Fixture | Source | Licence | Components | Connections | Import + render |
| --- | --- | --- | ---: | ---: | ---: |
| `microservices-demo.k8s.yaml` | GoogleCloudPlatform/microservices-demo `release/kubernetes-manifests.yaml` | Apache-2.0 | 14 | 18 | 30 ms |
| `guestbook.k8s.yaml` | kubernetes/examples `web/guestbook/all-in-one` | Apache-2.0 | 7 | 4 | 7 ms |
| `bank-of-anthos-accounts-db.k8s.yaml` | GoogleCloudPlatform/bank-of-anthos `kubernetes-manifests/accounts-db.yaml` | Apache-2.0 | 3 | 2 | 19 ms |
| `rds-complete-postgres.main.tf` | terraform-aws-modules/terraform-aws-rds `examples/complete-postgres` | Apache-2.0 | 7 | 7 | 4 ms |
| `apigateway-v2-complete-http.main.tf` | terraform-aws-modules/terraform-aws-apigateway-v2 `examples/complete-http` | Apache-2.0 | 8 | 10 | 87 ms |
| `swagger-petstore.openapi.yaml` | swagger-api/swagger-petstore | Apache-2.0 | 11 | 11 | 18 ms |
| `petstore-expanded.swagger.json` | OAI/learn.openapis.org `examples/v2.0` | CC-BY-4.0 | 6 | 5 | 6 ms |
| `callback-example.openapi.yaml` | OAI/learn.openapis.org `examples/v3.0` | CC-BY-4.0 | 4 | 3 | 11 ms |
| `vite-ci.workflow.yml` | vitejs/vite `.github/workflows/ci.yml` | MIT | 6 | 5 | 10 ms |
| `starter-aws-ecs.workflow.yml` | actions/starter-workflows `deployments/aws.yml` | MIT | 6 | 5 | 3 ms |
| `microservices-demo-ci-main.workflow.yaml` | GoogleCloudPlatform/microservices-demo `.github/workflows/ci-main.yaml` | Apache-2.0 | 5 | 4 | 5 ms |

Times are one cold run of `node --import tsx scripts/check-import.ts` on the sandbox (import plus animated SVG render). The largest is 87 ms, against the 1 s target.

## Results

- **Determinism:** every fixture imports to a deep-equal result twice and renders a byte-identical animated SVG on re-import (asserted in `scripts/check-import.ts`).
- **Valid projects:** every fixture round-trips through `project` / `parseProject`, renders with no `NaN`, `Infinity` or `undefined`, and quotes a source line as evidence for every component.
- **Lint gate:** 0 corner touches and 0 router fallbacks on all 11 new fixtures; every connection is in a tour or disclosed.
- **Relation rules** are pinned by targeted assertions: Service selector → Deployment, Ingress → Service, Secret, claim and HPA references, cluster DNS names, namespace groups and Service folding; Terraform module and resource references, `depends_on`, references through locals and nested blocks, no references read from strings or comments, VPC grouping; OpenAPI tag components, fifteen-component cap with "Other endpoints" and a note naming schemas not drawn, schemes, callbacks and webhooks; Actions `needs`, triggers, environments, cloud steps, local and remote reusable workflows.
- **Rejections** give a message, not a crash: RBAC-only manifests, broken YAML (with its line), an unclosed or unknown Terraform block (with its line), helper-only Terraform, OpenAPI without paths or of an unsupported version, a workflow without jobs.
- **GitHub import:** `lib/import/repo.ts` picks the source from the tree (Archie IR, Mermaid, compose, Kubernetes directory or bundle, Terraform directory, OpenAPI, then Actions), joining up to 20 files and 200,000 characters. It is unit-tested on synthetic trees. Browser check against `npm run cf:local`: blob links to the guestbook manifests and the Petstore OpenAPI file were drawn instantly with "No credit used", with no `/api/wallet` or `/api/generate` request; a Markdown blob still took the document path. The repository-root path could not be exercised end to end because the sandbox proxy refuses `api.github.com` (the route reports "GitHub rate limit reached").
- `npx tsc --noEmit -p .` is clean; ESLint shows no new errors (the 5 known ones in `app/page.tsx` and `components/studio/diagram-studio.tsx` remain); `npm run -s check:engine`, `scripts/check-studio.ts` and `scripts/benchmark/check-inputs.mjs` pass.

## Known limitations

- **Kubernetes:** Helm templates, Kustomize overlays and CRDs are not rendered or expanded. Custom resources are named in a warning and not drawn. Calls a program makes without a Service name in its env or ConfigMaps (the guestbook frontend finds Redis in code) are not shown. Above 15 resources, a ClusterIP Service that fronts exactly one workload is drawn as that workload, and a note lists them. References across namespaces by short name are not resolved.
- **Terraform:** this is a block reader, not an HCL parser. `.tf.json`, `dynamic` blocks, `for_each` instance keys and `count` indices are not interpreted. Module internals are not expanded. Variables, outputs and locals are not components. Every reference is drawn as a dependency, because a reference shows wiring, not runtime traffic. Helper resources (random, null, tls, time, local files) and lookup data sources are listed in notes.
- **OpenAPI:** external `$ref` files and path-item `$ref`s are not fetched. Schemas that only other schemas reference are counted, not drawn. More than 8 tag groups fold into "Other endpoints". The services behind an API are not described by the document, so they are not drawn.
- **GitHub Actions:** individual steps are not components; only steps that reach outside the runner are drawn. Matrix expansion and `if:` conditions are shown in descriptions, not as branches. Composite actions and remote reusable workflows are not fetched.
- **Repository import:** only one source is drawn per repository, chosen by priority. `examples/`, `docs/`, `test/` and vendored trees are skipped, so a module repository whose only Terraform is under `examples/` falls back to README. A Mermaid block inside architecture.md is not yet used. Private repositories are not reachable.
- **Pre-existing:** `dify.compose.yaml` (20 components, 44 connections) takes about 1.7 s to render, over the 1 s target. The render is not part of this change, so the 1 s assertion covers the new formats only.
