// Imported from the user-authored icon library. IDs remain append-only.
export const isometryNewIds=["accelerator", "attention", "browser_use", "checkpoint", "computer_use", "dataset", "decoder", "distill", "download", "embedding", "encoder", "environment", "experts", "file_access", "fine_tune", "goal", "gradient", "orchestrator", "reflect", "rlhf", "sandbox", "screen_read", "self_improve", "spawn", "swarm", "tokenizer", "transformer", "ab_test", "ad_spend", "air_freight", "assembly", "benchmark", "bottleneck", "brand", "budget", "campaign", "capacity", "cashflow", "churn", "compliance", "consolidation", "conversion", "cross_dock", "customer", "deal", "debt", "episodic", "escalation", "expense", "first_mile", "forecast", "forgetting", "funnel", "gantt", "hiring", "inventory", "investment", "invoice", "kpi", "last_mile", "launch", "lead", "ledger", "line_haul", "loan", "long_context", "meeting", "packaging", "payroll", "pricing", "procedural", "profit", "quality", "rating", "reach", "reasoning", "referral", "regulation", "reserve", "returns", "revenue", "risk", "search_tree", "segment", "semantic", "sourcing", "storefront", "strategy", "subscription", "supplier", "synthetic_data", "tax", "team", "tracking", "transfer", "vector_store", "warehouse", "working_memory", "world_model"] as const;
export const isometryCatalog={
  "accelerator": {
    "label": "Accelerator / GPU",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "GPU or other hardware accelerator used for model computation."
  },
  "attention": {
    "label": "Attention",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Model attention operation over input tokens."
  },
  "browser_use": {
    "label": "Browser use",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Agent action in a web browser, such as navigating or interacting with a page."
  },
  "checkpoint": {
    "label": "Checkpoint",
    "family": "compute",
    "secondary": "compute",
    "kind": "storage",
    "meaning": "Saved model or training state used to resume or restore execution."
  },
  "computer_use": {
    "label": "Computer use",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Agent interaction with a desktop screen, pointer or keyboard."
  },
  "dataset": {
    "label": "Training dataset",
    "family": "compute",
    "secondary": "compute",
    "kind": "storage",
    "meaning": "A dataset explicitly used for training or evaluation."
  },
  "decoder": {
    "label": "Decoder",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Model decoder producing output from a encoded representation."
  },
  "distill": {
    "label": "Distillation",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "Transfer from a teacher model to a smaller student model."
  },
  "download": {
    "label": "File download",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "User saves an asset from the product to their device."
  },
  "embedding": {
    "label": "Embedding",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Conversion of inputs to numerical vector representations."
  },
  "encoder": {
    "label": "Encoder",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Model encoder converting input into an internal representation."
  },
  "environment": {
    "label": "Environment",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Environment an agent observes and acts within."
  },
  "experts": {
    "label": "Mixture of experts",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Mixture-of-experts routing and expert model computation."
  },
  "file_access": {
    "label": "File access",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Agent reads or writes files through an explicit capability."
  },
  "fine_tune": {
    "label": "Fine-tuning",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "Training that adapts an existing model to a task or dataset."
  },
  "goal": {
    "label": "Goal",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "Explicit target or success criterion for an agent task."
  },
  "gradient": {
    "label": "Gradient descent",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "Gradient-based optimization of model parameters."
  },
  "orchestrator": {
    "label": "Orchestrator",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Coordinates agent tasks, workers or tool actions."
  },
  "reflect": {
    "label": "Reflection",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "Explicit review or evaluation of an agent output; does not depict private model reasoning."
  },
  "rlhf": {
    "label": "RLHF",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "Training with human preference or reward feedback."
  },
  "sandbox": {
    "label": "Code sandbox",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Isolated environment used to execute agent code."
  },
  "screen_read": {
    "label": "Screen reading",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Agent captures or reads information visible on a screen."
  },
  "self_improve": {
    "label": "Self-improvement",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "Explicit iterative improvement workflow; not implicit training during inference."
  },
  "spawn": {
    "label": "Spawn sub-agent",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "Creation of a child agent or delegated task."
  },
  "swarm": {
    "label": "Agent swarm",
    "family": "operations",
    "secondary": "operations",
    "kind": "service",
    "meaning": "Coordination and message passing between multiple agents."
  },
  "tokenizer": {
    "label": "Tokenizer",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Splits input into model tokens or reconstructs text from tokens."
  },
  "transformer": {
    "label": "Transformer",
    "family": "compute",
    "secondary": "compute",
    "kind": "service",
    "meaning": "Transformer model layers and residual connections."
  },
  "ab_test": {
    "label": "A/B test",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "experiment, split test. Distinguish from: compare, evaluate."
  },
  "ad_spend": {
    "label": "Ad spend",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "paid media budget. Distinguish from: expense (generic), campaign."
  },
  "air_freight": {
    "label": "Air freight / launch cargo",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "air cargo, launch cargo, any flight leg. Distinguish from: launch (product/rocket launch), line_haul."
  },
  "assembly": {
    "label": "Assembly line",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "manufacturing, make step. Distinguish from: pipeline, builder."
  },
  "benchmark": {
    "label": "Benchmark / leaderboard",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "leaderboard, benchmark ranking. Distinguish from: evaluate (scoring one), kpi."
  },
  "bottleneck": {
    "label": "Bottleneck / constraint",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "constraint, throughput limit. Distinguish from: queue (buffer), capacity."
  },
  "brand": {
    "label": "Brand",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "brand, identity. Distinguish from: campaign, launch."
  },
  "budget": {
    "label": "Budget allocation",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "allocation, planning envelopes. Distinguish from: forecast."
  },
  "campaign": {
    "label": "Campaign",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "campaign, promotion, content push. Distinguish from: ad_spend, brand."
  },
  "capacity": {
    "label": "Capacity / utilisation",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "utilisation, headroom. Distinguish from: reserve (cash), bottleneck."
  },
  "cashflow": {
    "label": "Cash flow",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "cash moving through the business, working capital. Distinguish from: transfer (one payment)."
  },
  "churn": {
    "label": "Churn",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "churn, attrition. Distinguish from: forgetting, cancel."
  },
  "compliance": {
    "label": "Compliance",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "standing policy, certification, regulatory conformance. Distinguish from: approval (one gate), safety (agent guardrail)."
  },
  "consolidation": {
    "label": "Memory consolidation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "consolidation, summarisation, compaction. Distinguish from: merge, distill."
  },
  "conversion": {
    "label": "Conversion",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "conversion event, sign-up, purchase. Distinguish from: transform, gateway."
  },
  "cross_dock": {
    "label": "Cross-dock / hub",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "hub, sortation, transhipment. Distinguish from: warehouse, gateway."
  },
  "customer": {
    "label": "Customer / user",
    "family": "compute",
    "secondary": "compute",
    "kind": "client",
    "meaning": "customer, user, buyer. Distinguish from: team (staff), lead."
  },
  "deal": {
    "label": "Deal / contract",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "closed deal, contract, partnership. Distinguish from: approval, regulation."
  },
  "debt": {
    "label": "Debt / liability",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "liabilities, loans owed, leverage. Distinguish from: loan (the lending act)."
  },
  "episodic": {
    "label": "Episodic memory",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "episodic memory, interaction history. Distinguish from: memory (generic), dataset."
  },
  "escalation": {
    "label": "Escalation",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "escalation path, tiered support. Distinguish from: alert, handoff."
  },
  "expense": {
    "label": "Expense / cost",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "cost, opex, spend line. Distinguish from: ad_spend (marketing specifically), tax."
  },
  "first_mile": {
    "label": "First mile / pickup",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "pickup, collection. Distinguish from: last_mile, upload."
  },
  "forecast": {
    "label": "Forecast",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "projection, plan vs actual. Distinguish from: timeseries, gantt."
  },
  "forgetting": {
    "label": "Forgetting / decay",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "decay, eviction, TTL. Distinguish from: sink, churn."
  },
  "funnel": {
    "label": "Marketing funnel",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "marketing/sales funnel stages. Distinguish from: filter (UI), conversion (one step)."
  },
  "gantt": {
    "label": "Timeline / plan",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "timeline, roadmap, schedule. Distinguish from: pipeline, scheduler."
  },
  "hiring": {
    "label": "Hiring / onboarding",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "hiring, onboarding, headcount. Distinguish from: spawn."
  },
  "inventory": {
    "label": "Inventory / stock",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "stock on hand, SKUs. Distinguish from: warehouse (the site), storage."
  },
  "investment": {
    "label": "Investment / capex",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "capex, funding, R&D spend. Distinguish from: loan, launch."
  },
  "invoice": {
    "label": "Invoice / billing",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "billing, AR/AP documents. Distinguish from: form, checkout."
  },
  "kpi": {
    "label": "KPI / target",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "KPI, OKR, target. Distinguish from: dashboard (many), goal (agent)."
  },
  "last_mile": {
    "label": "Last mile / delivery",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "final delivery. Distinguish from: navigation, first_mile."
  },
  "launch": {
    "label": "Launch",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "product launch, go-live, (literal) launch. Distinguish from: start (process trigger), air_freight."
  },
  "lead": {
    "label": "Lead generation",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "lead gen, top of funnel. Distinguish from: customer."
  },
  "ledger": {
    "label": "Ledger / accounting",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "accounting, bookkeeping, audit trail. Distinguish from: dataset, memory."
  },
  "line_haul": {
    "label": "Line haul / freight",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "trunk transport, freight leg. Distinguish from: air_freight, container."
  },
  "loan": {
    "label": "Loan / credit",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "credit, lending, financing. Distinguish from: debt (the burden), investment."
  },
  "long_context": {
    "label": "Long context",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "long context, document length. Distinguish from: context."
  },
  "meeting": {
    "label": "Meeting / sync",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "meeting, sync, committee. Distinguish from: orchestrator."
  },
  "packaging": {
    "label": "Packaging",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "pack step, kitting. Distinguish from: container."
  },
  "payroll": {
    "label": "Payroll / compensation",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "payroll, compensation, benefits. Distinguish from: transfer."
  },
  "pricing": {
    "label": "Pricing",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "price, tariff, discount. Distinguish from: checkout."
  },
  "procedural": {
    "label": "Procedural memory / skill",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "procedural memory, skills, playbooks. Distinguish from: library, tool."
  },
  "profit": {
    "label": "Profit / margin",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "margin, EBITDA, bottom line. Distinguish from: revenue."
  },
  "quality": {
    "label": "Quality inspection",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "QA/QC inspection. Distinguish from: evaluate (models), compliance."
  },
  "rating": {
    "label": "Rating / feedback",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "reviews, NPS, CSAT. Distinguish from: rlhf, evaluate."
  },
  "reach": {
    "label": "Reach / audience",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "reach, impressions, awareness. Distinguish from: fanout (systems), remote_control."
  },
  "reasoning": {
    "label": "Reasoning chain",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "Explicit, documented reasoning stages or published explanations; never infer or depict hidden chain of thought."
  },
  "referral": {
    "label": "Referral",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "referral, word of mouth. Distinguish from: handoff (agents)."
  },
  "regulation": {
    "label": "Regulation / legal",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "law, legal, court, ruling. Distinguish from: compliance, deal."
  },
  "reserve": {
    "label": "Cash reserve / balance",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "cash balance, runway, treasury. Distinguish from: capacity (goods)."
  },
  "returns": {
    "label": "Returns / reverse logistics",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "RMA, reverse logistics. Distinguish from: undo, retry."
  },
  "revenue": {
    "label": "Revenue / income",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "income, sales revenue, top line. Distinguish from: profit (after cost), cashflow (movement)."
  },
  "risk": {
    "label": "Risk",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "risk, exposure, fragility. Distinguish from: alert (already firing)."
  },
  "search_tree": {
    "label": "Search tree / planning",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "tree search, MCTS, planning over branches. Distinguish from: plan, decision."
  },
  "segment": {
    "label": "Segmentation",
    "family": "compute",
    "secondary": "compute",
    "kind": "pipeline",
    "meaning": "segmentation, cohorts, personas. Distinguish from: decompose, parallel."
  },
  "semantic": {
    "label": "Semantic memory",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "semantic memory, facts, knowledge graph. Distinguish from: schema."
  },
  "sourcing": {
    "label": "Sourcing / vendor selection",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "procurement, vendor selection. Distinguish from: decision."
  },
  "storefront": {
    "label": "Store / point of sale",
    "family": "operations",
    "secondary": "operations",
    "kind": "client",
    "meaning": "retail store, POS site, branch. Distinguish from: checkout (UI), customer."
  },
  "strategy": {
    "label": "Strategy / direction",
    "family": "interface",
    "secondary": "interface",
    "kind": "pipeline",
    "meaning": "strategy, direction, north star. Distinguish from: plan (agent), navigation."
  },
  "subscription": {
    "label": "Subscription / recurring",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "recurring billing, SaaS revenue. Distinguish from: revenue."
  },
  "supplier": {
    "label": "Supplier / factory",
    "family": "operations",
    "secondary": "operations",
    "kind": "client",
    "meaning": "vendor, plant, origin of goods. Distinguish from: external (software), sourcing (choosing)."
  },
  "synthetic_data": {
    "label": "Synthetic data",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "synthetic/generated data. Distinguish from: dataset."
  },
  "tax": {
    "label": "Tax",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "tax, duties, levies. Distinguish from: expense."
  },
  "team": {
    "label": "Team",
    "family": "interface",
    "secondary": "interface",
    "kind": "client",
    "meaning": "team, department, staff. Distinguish from: swarm, customer."
  },
  "tracking": {
    "label": "Tracking / visibility",
    "family": "operations",
    "secondary": "operations",
    "kind": "pipeline",
    "meaning": "shipment visibility, ETA. Distinguish from: probe, discovery."
  },
  "transfer": {
    "label": "Transfer / settlement",
    "family": "data",
    "secondary": "data",
    "kind": "pipeline",
    "meaning": "payment, settlement, remittance. Distinguish from: cashflow, payroll."
  },
  "vector_store": {
    "label": "Vector store",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "vector DB, ANN index. Distinguish from: embedding, database."
  },
  "warehouse": {
    "label": "Warehouse / inbound",
    "family": "operations",
    "secondary": "operations",
    "kind": "storage",
    "meaning": "DC, fulfilment centre, inbound. Distinguish from: inventory, cross_dock."
  },
  "working_memory": {
    "label": "Working memory / scratchpad",
    "family": "data",
    "secondary": "data",
    "kind": "storage",
    "meaning": "scratchpad, short-term state. Distinguish from: context."
  },
  "world_model": {
    "label": "World model / simulation",
    "family": "data",
    "secondary": "data",
    "kind": "service",
    "meaning": "world model, simulator, digital twin. Distinguish from: environment."
  }
} as const;
export const isometryIndex=[
  {
    "id": "ab_test",
    "label": "A/B test",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "accelerator",
    "label": "Accelerator / GPU",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "ad_spend",
    "label": "Ad spend",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "air_freight",
    "label": "Air freight / launch cargo",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "alert",
    "label": "Alerting",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "approval",
    "label": "Human approval",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "assembly",
    "label": "Assembly line",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "attach",
    "label": "Attach context",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "attention",
    "label": "Attention",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "audio_output",
    "label": "Spoken response",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "batch",
    "label": "Batch processing",
    "group": "process",
    "family": "violet"
  },
  {
    "id": "benchmark",
    "label": "Benchmark / leaderboard",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "bottleneck",
    "label": "Bottleneck / constraint",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "brand",
    "label": "Brand",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "bridge",
    "label": "Adapter / bridge",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "browser_use",
    "label": "Browser use",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "budget",
    "label": "Budget allocation",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "builder",
    "label": "Builder",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "cache",
    "label": "Cache",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "camera_input",
    "label": "Camera capture",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "campaign",
    "label": "Campaign",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "cancel",
    "label": "Stop / cancel",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "capacity",
    "label": "Capacity / utilisation",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "cashflow",
    "label": "Cash flow",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "checkout",
    "label": "Checkout",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "checkpoint",
    "label": "Checkpoint",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "churn",
    "label": "Churn",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "citation",
    "label": "Source citation",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "clarify",
    "label": "Clarification",
    "group": "ai",
    "family": "blue"
  },
  {
    "id": "cli",
    "label": "Command line",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "click",
    "label": "Click / tap",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "client",
    "label": "Frontend",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "cluster",
    "label": "Cluster",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "collector",
    "label": "Metrics collector",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "compare",
    "label": "Compare options",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "compiler",
    "label": "Compiler / codegen",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "complete",
    "label": "Completion",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "compliance",
    "label": "Compliance",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "component",
    "label": "UI component",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "compositor",
    "label": "Compositor",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "computer_use",
    "label": "Computer use",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "consolidation",
    "label": "Memory consolidation",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "container",
    "label": "Container",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "context",
    "label": "Context window",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "conversion",
    "label": "Conversion",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "cross_dock",
    "label": "Cross-dock / hub",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "customer",
    "label": "Customer / user",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "dashboard",
    "label": "Dashboard",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "database",
    "label": "Database",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "dataset",
    "label": "Training dataset",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "deal",
    "label": "Deal / contract",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "debt",
    "label": "Debt / liability",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "decision",
    "label": "Decision",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "decoder",
    "label": "Decoder",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "decompose",
    "label": "Task decomposition",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "diff",
    "label": "Review changes",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "discovery",
    "label": "Service discovery",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "distill",
    "label": "Distillation",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "download",
    "label": "File download",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "editor",
    "label": "Edit / compose",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "embedding",
    "label": "Embedding",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "empty",
    "label": "Empty state",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "encoder",
    "label": "Encoder",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "encryption",
    "label": "Encryption",
    "group": "process",
    "family": "teal"
  },
  {
    "id": "environment",
    "label": "Environment",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "episodic",
    "label": "Episodic memory",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "escalation",
    "label": "Escalation",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "evaluate",
    "label": "Evaluation",
    "group": "ai",
    "family": "amber"
  },
  {
    "id": "expense",
    "label": "Expense / cost",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "experts",
    "label": "Mixture of experts",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "external",
    "label": "External system",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "fanout",
    "label": "Fan-out",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "file_access",
    "label": "File access",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "filter",
    "label": "Filter / sort",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "fine_tune",
    "label": "Fine-tuning",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "first_mile",
    "label": "First mile / pickup",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "forecast",
    "label": "Forecast",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "forgetting",
    "label": "Forgetting / decay",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "form",
    "label": "Form submission",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "function",
    "label": "Function",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "funnel",
    "label": "Marketing funnel",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "gantt",
    "label": "Timeline / plan",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "gateway",
    "label": "API gateway",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "gesture",
    "label": "Gesture",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "goal",
    "label": "Goal",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "gradient",
    "label": "Gradient descent",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "handoff",
    "label": "Agent handoff",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "hiring",
    "label": "Hiring / onboarding",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "ingest",
    "label": "Ingest endpoint",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "inventory",
    "label": "Inventory / stock",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "investment",
    "label": "Investment / capex",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "invoice",
    "label": "Invoice / billing",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "keyboard",
    "label": "Keyboard shortcut",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "kpi",
    "label": "KPI / target",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "last_mile",
    "label": "Last mile / delivery",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "launch",
    "label": "Launch",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "lead",
    "label": "Lead generation",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "learn",
    "label": "Model training",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "ledger",
    "label": "Ledger / accounting",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "library",
    "label": "Library / SDK",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "line_haul",
    "label": "Line haul / freight",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "load_balancer",
    "label": "Load balancer",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "loan",
    "label": "Loan / credit",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "long_context",
    "label": "Long context",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "media",
    "label": "Media loading",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "meeting",
    "label": "Meeting / sync",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "memory",
    "label": "Agent memory",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "merge",
    "label": "Join / merge",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "mobile",
    "label": "Mobile interface",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "model",
    "label": "Model inference",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "multimodal",
    "label": "Multimodal input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "navigation",
    "label": "Navigation",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "observe",
    "label": "Observation",
    "group": "ai",
    "family": "amber"
  },
  {
    "id": "orchestrator",
    "label": "Orchestrator",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "packaging",
    "label": "Packaging",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "parallel",
    "label": "Parallel split",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "payroll",
    "label": "Payroll / compensation",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "pipeline",
    "label": "Build / delivery",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "plan",
    "label": "Task planning",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "plugin",
    "label": "Plugin / extension",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "preview",
    "label": "Detail preview",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "pricing",
    "label": "Pricing",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "probe",
    "label": "Health probe",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "procedural",
    "label": "Procedural memory / skill",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "profit",
    "label": "Profit / margin",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "quality",
    "label": "Quality inspection",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "query",
    "label": "Query engine",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "queue",
    "label": "Message queue",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "rating",
    "label": "Rating / feedback",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reach",
    "label": "Reach / audience",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reasoning",
    "label": "Reasoning chain",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "referral",
    "label": "Referral",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reflect",
    "label": "Reflection",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "refresh",
    "label": "Refresh",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "registry",
    "label": "Registry / catalog",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "regulation",
    "label": "Regulation / legal",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "remote_control",
    "label": "Remote control",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "reserve",
    "label": "Cash reserve / balance",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "retrieval",
    "label": "Knowledge retrieval",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "retry",
    "label": "Retry / correction",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "returns",
    "label": "Returns / reverse logistics",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "revenue",
    "label": "Revenue / income",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "risk",
    "label": "Risk",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "rlhf",
    "label": "RLHF",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "runtime",
    "label": "Runtime / engine",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "safety",
    "label": "Safety check",
    "group": "ai",
    "family": "blue"
  },
  {
    "id": "sandbox",
    "label": "Code sandbox",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "scheduler",
    "label": "Scheduler",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "schema",
    "label": "Data model",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "scraper",
    "label": "Scraper / exporter",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "screen_read",
    "label": "Screen reading",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "search",
    "label": "Search input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "search_tree",
    "label": "Search tree / planning",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "security",
    "label": "Identity / policy",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "segment",
    "label": "Segmentation",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "self_improve",
    "label": "Self-improvement",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "semantic",
    "label": "Semantic memory",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "service",
    "label": "Service",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "session",
    "label": "User session",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "sink",
    "label": "Sink / egress",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "sourcing",
    "label": "Sourcing / vendor selection",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "spawn",
    "label": "Spawn sub-agent",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "start",
    "label": "Start / trigger",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "state",
    "label": "UI state change",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "step",
    "label": "Process step",
    "group": "process",
    "family": "violet"
  },
  {
    "id": "storage",
    "label": "Object storage",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "storefront",
    "label": "Store / point of sale",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "strategy",
    "label": "Strategy / direction",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "stream",
    "label": "Streaming response",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "subscription",
    "label": "Subscription / recurring",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "supplier",
    "label": "Supplier / factory",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "swarm",
    "label": "Agent swarm",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "synthetic_data",
    "label": "Synthetic data",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "tax",
    "label": "Tax",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "team",
    "label": "Team",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "timeseries",
    "label": "Time-series store",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "tokenizer",
    "label": "Tokenizer",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "tool",
    "label": "Tool invocation",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "tooltip",
    "label": "Contextual help",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "tracking",
    "label": "Tracking / visibility",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "transfer",
    "label": "Transfer / settlement",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "transform",
    "label": "Data transformation",
    "group": "process",
    "family": "teal"
  },
  {
    "id": "transformer",
    "label": "Transformer",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "undo",
    "label": "Undo / restore",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "upload",
    "label": "File upload",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "vector_store",
    "label": "Vector store",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "voice",
    "label": "Voice input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "wait",
    "label": "Wait / delay",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "warehouse",
    "label": "Warehouse / inbound",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "wearable",
    "label": "Wearable interface",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "worker",
    "label": "Background worker",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "working_memory",
    "label": "Working memory / scratchpad",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "world_model",
    "label": "World model / simulation",
    "group": "cognition",
    "family": "teal"
  }
] as const;
