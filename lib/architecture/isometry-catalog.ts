// Imported from the user-authored icon library. IDs remain append-only.
export const isometryNewIds=["accelerator", "attention", "browser_use", "checkpoint", "computer_use", "dataset", "decoder", "distill", "download", "embedding", "encoder", "environment", "experts", "file_access", "fine_tune", "goal", "gradient", "orchestrator", "reflect", "rlhf", "sandbox", "screen_read", "self_improve", "spawn", "swarm", "tokenizer", "transformer"] as const;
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
  }
} as const;
export const isometryIndex=[
  {
    "id": "accelerator",
    "label": "Accelerator / GPU",
    "group": "training",
    "family": "violet"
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
    "id": "cancel",
    "label": "Stop / cancel",
    "group": "process",
    "family": "amber"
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
    "id": "evaluate",
    "label": "Evaluation",
    "group": "ai",
    "family": "amber"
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
    "id": "ingest",
    "label": "Ingest endpoint",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "keyboard",
    "label": "Keyboard shortcut",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "learn",
    "label": "Model training",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "library",
    "label": "Library / SDK",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "load_balancer",
    "label": "Load balancer",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "media",
    "label": "Media loading",
    "group": "frontend",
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
    "id": "parallel",
    "label": "Parallel split",
    "group": "process",
    "family": "amber"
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
    "id": "probe",
    "label": "Health probe",
    "group": "architecture",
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
    "id": "remote_control",
    "label": "Remote control",
    "group": "frontend",
    "family": "blue"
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
    "id": "security",
    "label": "Identity / policy",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "self_improve",
    "label": "Self-improvement",
    "group": "agentic",
    "family": "amber"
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
    "id": "stream",
    "label": "Streaming response",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "swarm",
    "label": "Agent swarm",
    "group": "agentic",
    "family": "amber"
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
  }
] as const;
