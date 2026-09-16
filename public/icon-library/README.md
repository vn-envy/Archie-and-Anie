# Archie & Anie — final icon library

66 reusable icons, 36 additions. Four variants per icon: light, dark, light-active, dark-active. Individual SVGs use a 130-unit viewBox around a centered 100-unit maximum silhouette; PNGs are 256 × 256 with transparent backgrounds.

Open index.html for the searchable gallery and animated examples. Keep this folder intact for relative asset links.

## Architecture (30)

- **Frontend** (`client`): Browser or customer-facing application
- **Service** (`service`): General server or service; use when no more specific role applies
- **Database** (`database`): General relational or document database
- **Message queue** (`queue`): Buffered asynchronous messages or jobs
- **Object storage** (`storage`): Files, blobs, or object storage
- **External system** (`external`): System outside the architecture boundary
- **Build / delivery** (`pipeline`): Build, bundling, release or CI/CD stages
- **Identity / policy** (`security`): Authentication, authorization or permission enforcement
- **API gateway** (`gateway`): Entry point routing API requests to services
- **Load balancer** (`load_balancer`): Distributes requests among replicas
- **Cache** (`cache`): Fast ephemeral or in-memory data cache
- **Background worker** (`worker`): Consumes jobs or performs background work
- **Scheduler** (`scheduler`): Schedules periodic or future work
- **Container** (`container`): An explicitly described isolated container
- **Cluster** (`cluster`): A group of coordinated replicas or machines
- **Function** (`function`): An explicitly described serverless function or function execution unit
- **Command line** (`cli`): Command-line entry point or developer command tool
- **Library / SDK** (`library`): Reusable package, utility library or client SDK
- **Compiler / codegen** (`compiler`): Transforms source, macros or schemas into code
- **Plugin / extension** (`plugin`): Pluggable capability or extension module
- **Runtime / engine** (`runtime`): Executes code or manages an event loop; includes browser/webview engines
- **Adapter / bridge** (`bridge`): Binds or adapts two interfaces, runtimes or languages
- **Metrics collector** (`collector`): Receives or ingests telemetry samples
- **Scraper / exporter** (`scraper`): Pulls metrics from targets or exposes metrics to a scraper
- **Time-series store** (`timeseries`): Stores timestamped metric samples
- **Query engine** (`query`): Parses, plans or evaluates data queries
- **Alerting** (`alert`): Evaluates alert rules or routes notifications
- **Dashboard** (`dashboard`): Visualizes data or provides an administration interface
- **Registry / catalog** (`registry`): Stores named packages, metadata or registered resources
- **Service discovery** (`discovery`): Locates and tracks available targets or services

## Frontend (12)

- **Click / tap** (`click`): Explicit pointer or touch activation
- **Keyboard shortcut** (`keyboard`): Keyboard input or shortcut action
- **Gesture** (`gesture`): Swipe or drag interaction
- **Form submission** (`form`): Submit structured user input
- **Navigation** (`navigation`): Transition between pages or views
- **Contextual help** (`tooltip`): Tooltip or contextual explanation
- **UI state change** (`state`): Toggle or update interface state
- **User session** (`session`): Active user session and its context
- **Search input** (`search`): User enters a search; distinct from database query engine
- **Media loading** (`media`): Image or media asset loading
- **Refresh** (`refresh`): User refreshes a view or its data
- **UI component** (`component`): Reusable interactive frontend component

## Process (12)

- **Start / trigger** (`start`): Explicit workflow entry or trigger
- **Process step** (`step`): One named action in a workflow
- **Decision** (`decision`): Conditional choice between mutually exclusive routes
- **Parallel split** (`parallel`): Start concurrent branches; not a conditional decision
- **Join / merge** (`merge`): Synchronize or combine incoming branches
- **Human approval** (`approval`): Human review gate before proceeding
- **Wait / delay** (`wait`): Pause until a time or condition is met
- **Retry / correction** (`retry`): Repeat a failed step or revise an output
- **Batch processing** (`batch`): Process multiple items together
- **Data transformation** (`transform`): Map or reshape data; distinct from code compilation
- **Encryption** (`encryption`): Encrypt or decrypt data; distinct from identity checks
- **Completion** (`complete`): Terminal success or achieved milestone

## Ai (12)

- **Model inference** (`model`): Call a language or other inference model
- **Knowledge retrieval** (`retrieval`): Retrieve source material for a model
- **Task planning** (`plan`): Explicit emitted plan or sequence; never hidden model reasoning
- **Task decomposition** (`decompose`): Divide a task into smaller tasks
- **Tool invocation** (`tool`): Agent invokes a capability; distinct from the installed plugin itself
- **Agent memory** (`memory`): Persist or retrieve agent memory
- **Observation** (`observe`): Receive an environment observation or event
- **Safety check** (`safety`): Evaluate or block unsafe input or output
- **Context window** (`context`): Bounded context supplied to a model
- **Evaluation** (`evaluate`): Score or compare output against criteria
- **Clarification** (`clarify`): Request missing information or resolve ambiguity
- **Model training** (`learn`): Explicit training or learning stage; not implied by inference

## Selection rules

Reuse a shape when roles match. Use model inference for model calls; query engine for data queries; search input for user search. Human approval also covers human-in-the-loop review. Tool invocation depicts an action while plugin depicts a component. Completion covers milestones; retry covers explicit correction loops. API requests are labeled request edges between components. Generic page loading uses wait; image loading uses media. Do not invent training or hidden reasoning stages. Color indicates function, not a security guarantee.

## Validation

All 264 icon states pass size, center and SVG rasterization checks, including 48px output. Light and dark sheets visually reviewed. Three examples are authored illustrations, not live AI extraction benchmarks. No additional paid API calls were made. The expanded catalog increases prompt length slightly; the prior extraction-cost benchmark has not been rerun.
