# Import fixtures

Inputs for `scripts/check-import.ts`. They are only parsed; nothing is executed or fetched.

Copied unmodified from public repositories on 27 September 2026 (default branch at that time):

| File | Source | License |
| --- | --- | --- |
| `dify.compose.yaml` | [langgenius/dify `docker/docker-compose.yaml`](https://github.com/langgenius/dify/blob/main/docker/docker-compose.yaml) | Dify Open Source License, see `public/examples/DIFY-LICENSE.txt` |
| `dify.*_workflow.yml`, `dify.loop_contains_answer.yml` | [langgenius/dify `api/tests/fixtures/workflow/`](https://github.com/langgenius/dify/tree/main/api/tests/fixtures/workflow) | Dify Open Source License |
| `supabase.compose.yml` | [supabase/supabase `docker/docker-compose.yml`](https://github.com/supabase/supabase/blob/master/docker/docker-compose.yml) | Apache-2.0 |
| `n8n-starter.compose.yml`, `n8n-starter.workflow.json` | [n8n-io/self-hosted-ai-starter-kit](https://github.com/n8n-io/self-hosted-ai-starter-kit) | Apache-2.0 |
| `microservices-demo.k8s.yaml` | [GoogleCloudPlatform/microservices-demo `release/kubernetes-manifests.yaml`](https://github.com/GoogleCloudPlatform/microservices-demo/blob/main/release/kubernetes-manifests.yaml) | Apache-2.0 |
| `guestbook.k8s.yaml` | [kubernetes/examples `web/guestbook/all-in-one/guestbook-all-in-one.yaml`](https://github.com/kubernetes/examples/blob/master/web/guestbook/all-in-one/guestbook-all-in-one.yaml) | Apache-2.0 |
| `bank-of-anthos-accounts-db.k8s.yaml` | [GoogleCloudPlatform/bank-of-anthos `kubernetes-manifests/accounts-db.yaml`](https://github.com/GoogleCloudPlatform/bank-of-anthos/blob/main/kubernetes-manifests/accounts-db.yaml) | Apache-2.0 |
| `rds-complete-postgres.main.tf` | [terraform-aws-modules/terraform-aws-rds `examples/complete-postgres/main.tf`](https://github.com/terraform-aws-modules/terraform-aws-rds/blob/master/examples/complete-postgres/main.tf) | Apache-2.0 |
| `apigateway-v2-complete-http.main.tf` | [terraform-aws-modules/terraform-aws-apigateway-v2 `examples/complete-http/main.tf`](https://github.com/terraform-aws-modules/terraform-aws-apigateway-v2/blob/master/examples/complete-http/main.tf) | Apache-2.0 |
| `swagger-petstore.openapi.yaml` | [swagger-api/swagger-petstore `src/main/resources/openapi.yaml`](https://github.com/swagger-api/swagger-petstore/blob/master/src/main/resources/openapi.yaml) | Apache-2.0 |
| `petstore-expanded.swagger.json` | [OAI/learn.openapis.org `examples/v2.0/json/petstore-expanded.json`](https://github.com/OAI/learn.openapis.org/blob/main/examples/v2.0/json/petstore-expanded.json) | CC-BY-4.0, © OpenAPI Initiative contributors |
| `callback-example.openapi.yaml` | [OAI/learn.openapis.org `examples/v3.0/callback-example.yaml`](https://github.com/OAI/learn.openapis.org/blob/main/examples/v3.0/callback-example.yaml) | CC-BY-4.0, © OpenAPI Initiative contributors |
| `vite-ci.workflow.yml` | [vitejs/vite `.github/workflows/ci.yml`](https://github.com/vitejs/vite/blob/main/.github/workflows/ci.yml) | MIT |
| `starter-aws-ecs.workflow.yml` | [actions/starter-workflows `deployments/aws.yml`](https://github.com/actions/starter-workflows/blob/main/deployments/aws.yml) | MIT |
| `microservices-demo-ci-main.workflow.yaml` | [GoogleCloudPlatform/microservices-demo `.github/workflows/ci-main.yaml`](https://github.com/GoogleCloudPlatform/microservices-demo/blob/main/.github/workflows/ci-main.yaml) | Apache-2.0 |

The fixture suffix names the format for the check: `.k8s.yaml`, `.tf`, `.openapi.yaml` / `.swagger.json`, `.workflow.yml`. The Kubernetes, Terraform, OpenAPI and Actions files were fetched through raw.githubusercontent.com; the GitHub API was not reachable from the sandbox, so the exact commit is the default branch on that date rather than a recorded SHA.

Written for these tests: `support.mmd` and `lead-agent.workflow.json`.
