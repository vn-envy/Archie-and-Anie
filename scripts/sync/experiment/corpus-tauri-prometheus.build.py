"""Offline, independently authored source labels and corpus builder.

Gold is written from immutable upstream before/after code, before experiment
outputs. This script does not invoke models, APIs or fetched repository code.
"""
from pathlib import Path
import hashlib
import json
import urllib.parse

APP = Path(__file__).resolve().parents[3]
OUT = APP.parent / 'outputs/sync-semantic-2026-09-27/corpus/tauri-prometheus'
SPECS = []

def ref(path, quote, side='before', following=None):
    return {'path': path, 'find': quote, 'side': side, 'following':following}

def node(id, label, kind, description, *proof):
    return dict(id=id, label=label, kind=kind, description=description, proof=list(proof))

def edge(id, source, target, label, kind, *proof):
    return dict(id=id, source=source, target=target, label=label, kind=kind, proof=list(proof))

def required(id, description, *proof):
    return dict(id=id, description=description, proof=list(proof))

def case(id, key, sha, category, split, scope, nodes, edges, decision, required, forbidden, rationale, flows=None, context_policy=None):
    SPECS.append(dict(id=id,key=key,sha=sha,category=category,split=split,scope=scope,nodes=nodes,edges=edges,decision=decision,required=required,forbidden=forbidden,rationale=rationale,flows=flows or [],context_policy=context_policy))

# Public pilot examples are development-only. These baselines are individually
# grounded in the actual snapshots rather than borrowed across repositories.
case('prometheus-release-link-noop','prometheus','76f12aeac2b14e759ecb3ac5299fc79ad23b672e','documentation-noop','development',
 'Release-maintenance capabilities: maintainers review dependency updates produced by Dependabot. Documentation URL spelling is below the component granularity.',
 [node('maintainers','Release maintainers','client','Review dependency updates before a release.',ref('RELEASE.md','A few days before a major or minor release, consider updating the dependencies.')),
  node('dependabot','Dependabot','service','Continuously updates dependencies automatically.',ref('RELEASE.md','Note that we use [Dependabot]'))],
 [edge('dependency_review','maintainers','dependabot','Review dependency updates','dependency',ref('RELEASE.md','Check the [dependencies GitHub label]'))],
 'unchanged',
 [required('retain_release_process','Keep the release-maintenance capabilities and dependency-review relation; only the documentation link target changes.',ref('RELEASE.md','Note that we use [Dependabot]'),ref('RELEASE.md','Note that we use [Dependabot]','after'))],
 ['Do not add or remove a running component because a Markdown link target changed.','Do not turn the documentation path correction into a new deployment or dependency-update mechanism.'],
 'The sole changed file is RELEASE.md and its sole hunk changes the Dependabot hyperlink from .github/dependabot.yml to scripts/dependabot.yml. The described capability is identical.')

case('tauri-invoke-rename-noop','tauri','0bf71877259fb351bc7291ed0c6c4dcaf9b1fff5','internal-refactor-noop','development',
 'Runtime plugin invocation between the webview, application manager, plugin store and a registered plugin. Components represent responsibilities rather than Rust method identifiers.',
 [node('webview','Webview','client','Passes a plugin invoke to the application manager.',ref('crates/tauri/src/webview/mod.rs','let mut handled = manager.extend_api(plugin, invoke);')),
  node('manager','Application manager','service','Routes a plugin invoke through the plugin store.',ref('crates/tauri/src/manager/mod.rs','pub fn extend_api(&self, plugin: &str, invoke: Invoke<R>) -> bool {')),
  node('plugin_store','Plugin store','service','Finds a named plugin and invokes its handler.',ref('crates/tauri/src/plugin.rs','pub(crate) fn extend_api(&mut self, plugin: &str, invoke: Invoke<R>) -> bool {')),
  node('plugin','Registered plugin','service','Handles a plugin-specific invocation.',ref('crates/tauri/src/plugin.rs','return p.extend_api(invoke);'))],
 [edge('invoke_manager','webview','manager','Dispatch plugin invoke','request',ref('crates/tauri/src/webview/mod.rs','let mut handled = manager.extend_api(plugin, invoke);')),
  edge('lookup_plugin','manager','plugin_store','Route to plugin store','request',ref('crates/tauri/src/manager/mod.rs','.extend_api(plugin, invoke)')),
  edge('handle_invoke','plugin_store','plugin','Invoke plugin handler','request',ref('crates/tauri/src/plugin.rs','return p.extend_api(invoke);'))],
 'unchanged',
 [required('preserve_dispatch','Keep the same plugin dispatch responsibilities and direction after the internal method renames.',ref('crates/tauri/src/webview/mod.rs','let mut handled = manager.extend_api(plugin, invoke);'),ref('crates/tauri/src/webview/mod.rs','let mut handled = manager.run_plugin_invoke_handler(plugin, invoke);','after')),
  required('preserve_hook','The plugin trait hook remains extend_api; renamed manager/store helpers do not add or remove a component.',ref('crates/tauri/src/plugin.rs','fn extend_api(&mut self, invoke: Invoke<R>) -> bool {','after'),ref('crates/tauri/src/plugin.rs','return p.extend_api(invoke);','after'))],
 ['Do not remove the plugin dispatch edge because extend_api was renamed at its caller.','Do not add a service or protocol named run_invoke_handler.'],
 'All four changed files are present. The manager/store call sites rename consistently, the plugin hook still executes, and protocol callback error handling is an equivalent match-to-unwrap_or_else rewrite.',
 flows=[dict(id='plugin_invoke',label='Invoke a registered plugin',description='A webview invoke is routed through the application manager and plugin store to its registered plugin.',edgeIds=['invoke_manager','lookup_plugin','handle_invoke'])])


# The following scopes intentionally vary between configuration contracts,
# public APIs, runtime callbacks and bounded library helpers.
CFG='crates/tauri-utils/src/config.rs'
case('tauri-directory-docs-noop','tauri','9f8922a0388986c38158e531707115ce473a3fa2','documentation-noop','development',
 'Application-directory override configuration: root and per-directory forms, validation and resolution contract. Prose examples are below this configuration-contract granularity.',
 [node('override','Directory override configuration','service','Accepts a single root or individually configured application directories.',ref(CFG,'pub enum AppDirectoriesOverride {')),
  node('directories','Individual directory settings','storage','Config, data, local-data, cache and log paths can be overridden independently.',ref(CFG,'pub struct AppDirectoryOverrides {'))],
 [edge('directory_settings','override','directories','Uses per-directory settings','dependency',ref(CFG,'Directories(AppDirectoryOverrides),'))],
 'unchanged',[required('same_contract','Retain root/per-directory forms and their validation; security documentation and example subfolder changes do not implement a runtime restriction.',ref(CFG,'validate_app_directory_override(path).map_err(DeError::custom)?;'),ref(CFG,'validate_app_directory_override(path).map_err(DeError::custom)?;','after'))],
 ['Do not claim that ./ or $DOCUMENT overrides become rejected.','Do not add a sandbox or change default directory paths based on documentation examples.'],
 'All three changed files alter documentation/schema descriptions and examples. Executable validation, fields and root/per-directory resolution descriptions remain unchanged.')

WV='packages/api/src/webview.ts'; WIN='packages/api/src/window.ts'; WWIN='packages/api/src/webviewWindow.ts'
WPL='crates/tauri/src/window/plugin.rs'; WVPL='crates/tauri/src/webview/plugin.rs'
case('tauri-background-color-payload','tauri','4fabe2ff1bfe28bbcd3335546caf7db7ff970706','request-contract-change','development',
 'JavaScript background-color APIs and their native window/webview command boundary. Include addressed target and payload contract; generated bundle mirrors the TypeScript APIs.',
 [node('js_api','JavaScript color APIs','client','Window, Webview and WebviewWindow send a color property through their background-color invokes.',ref(WV,"return invoke('plugin:webview|set_webview_background_color', { color })"),ref(WWIN,"return invoke('plugin:window|set_background_color', { color }).then(() => {")),
  node('window_command','Native window color command','service','Uses the optional label to choose a window and accepts the color under value.',ref(WPL,'setter!(set_background_color, Option<Color>);'),ref(WPL,'get_window(window, label)?.$cmd(value).map_err(Into::into)')),
  node('webview_command','Native webview color command','service','Accepts label and value for the webview background setter.',ref(WVPL,'set_webview_background_color,'),ref(WVPL,'value: $input,'))],
 [edge('window_color','js_api','window_command','Invoke window color setter','request',ref(WIN,"return invoke('plugin:window|set_background_color', { color })")),
  edge('webview_color','js_api','webview_command','Invoke webview color setter','request',ref(WV,"return invoke('plugin:webview|set_webview_background_color', { color })"))],
 'propose',[required('correct_payload','Update the JavaScript API contract to send label: this.label and value: color for all three APIs.',ref(WV,'label: this.label,','after','async setBackgroundColor('),ref(WV,'value: color','after'),ref(WIN,'value: color','after')),
  required('retain_sequence','WebviewWindow still invokes window first and webview after its promise resolves, now addressing its own label in both calls.',ref(WWIN,"return invoke('plugin:window|set_background_color', {",'after'),ref(WWIN,"return invoke('plugin:webview|set_webview_background_color', {",'after'))],
 ['Do not remove either native command or introduce a new color service.','Do not describe the corrected payload as {color} or claim all windows change together.'],
 'Native receiver context supplies the label/value contract. The changed call sites fix both payload field and target selection without changing the native command topology.')

case('tauri-watch-folder-alias','tauri','3f6701bfc37cf0057fec2fbfae1bc12b73bd3e34','configuration-addition','development',
 'Build configuration decoding and its additional watch-path field, including accepted field aliases. File-watcher implementation is outside this configuration-contract scope.',
 [node('build_config','Build configuration decoder','service','Accepts the additional-watch-directories alias for the additional watch-folders field.',ref(CFG,'#[serde(alias = "additional-watch-directories", default)]')),
  node('watch_paths','Additional watch paths','storage','Stores a defaultable vector of paths to watch during tauri dev.',ref(CFG,'pub additional_watch_folders: Vec<PathBuf>,'))],
 [edge('watch_configuration','build_config','watch_paths','Decodes watch paths','dependency',ref(CFG,'pub additional_watch_folders: Vec<PathBuf>,'))],
 'propose',[required('new_alias','Extend the decoder description with additional-watch-folders as another accepted spelling, retaining additional-watch-directories and the same defaultable field.',ref(CFG,'alias = "additional-watch-folders",','after'),ref(CFG,'alias = "additional-watch-directories",','after'))],
 ['Do not replace or remove the older alias.','Do not infer a new watcher process, default path or extra watch behavior from a serde alias.'],
 'The serde attribute gains one additional alias. The field, default, and underlying path collection are unchanged.')

case('tauri-permissions-policy-header','tauri','4a2c4803fdf7ddf24b691ca2109ff0080a1ff424','response-contract-change','heldout',
 'Configured security response headers and their HTTP response-builder mapping. Exact header names and conditional emission are part of the contract.',
 [node('header_config','Security header configuration','security','Optionally supplies a permissions_policy header value.',ref(CFG,'pub permissions_policy: Option<HeaderSource>,')),
  node('response_builder','HTTP header builder','service','When configured, emits the policy value under Permission-Policy.',ref(CFG,'self = self.header("Permission-Policy", value.to_string());'))],
 [edge('policy_header','header_config','response_builder','Supply configured policy','transfer',ref(CFG,'if let Some(value) = &headers.permissions_policy {'))],
 'propose',[required('correct_header','Update response-builder behavior to emit Permissions-Policy, plural, while preserving the optional configuration guard.',ref(CFG,'self = self.header("Permissions-Policy", value.to_string());','after'),ref(CFG,'if let Some(value) = &headers.permissions_policy {','after'))],
 ['Do not rename the Rust permissions_policy field or invent a new policy evaluator.','Do not imply the header is always emitted without configuration.'],
 'The response header spelling changes under the same guard; this is an externally observable response-contract correction.')

ASSET='crates/tauri/src/protocol/asset.rs'
case('tauri-asset-async-io','tauri','127aa176bde62d43ae06c5bb3dfbeb7d54c1658d','execution-connection-change','heldout',
 'Asset-protocol request processing, scoped filesystem access and response delivery, including the execution context of file IO.',
 [node('asset_handler','Asset protocol handler','service','Handles each request synchronously by loading its file response before responding.',ref(ASSET,'move |_, request, responder| match get_response(request, &scope, &window_origin) {')),
  node('asset_files','Scoped asset files','storage','Files are checked against the asset scope and opened through synchronous std file IO.',ref(ASSET,'use std::fs::File;'),ref(ASSET,'let mut file = match File::open(path.clone()) {')),
  node('responder','Protocol responder','client','Receives the loaded HTTP response or an internal-server-error response.',ref(ASSET,'Ok(response) => responder.respond(response),'))],
 [edge('load_asset','asset_handler','asset_files','Read scoped file','storage',ref(ASSET,'let mut file = match File::open(path.clone()) {')),
  edge('respond_asset','asset_handler','responder','Deliver asset response','transfer',ref(ASSET,'Ok(response) => responder.respond(response),'))],
 'propose',[required('async_execution','Represent spawning the asset work onto the async runtime and awaiting asynchronous file IO rather than loading synchronously in the protocol callback. Updating descriptions or adding a grounded async-runtime node is acceptable.',ref(ASSET,'crate::async_runtime::spawn(async move {','after'),ref(ASSET,'use tokio::fs::File;','after'),ref(ASSET,'let mut file = match File::open(path.clone()).await {','after')),
  required('preserve_constraints','Retain scoped file access, response delivery, and range/MIME behavior rather than replacing the asset protocol with a remote service.',ref(ASSET,'Ok(response) => responder.respond(response),','after'),ref(ASSET,'HttpRange::parse','after'))],
 ['Do not claim every request creates a new OS thread or new network service.','Do not remove the file scope check or infer parallel range reads from await.'],
 'The full handler shows scope checks and range logic retained while callback work is spawned and file operations are awaited.')

RWEB='crates/tauri/src/webview/mod.rs'; RWW='crates/tauri/src/webview/webview_window.rs'; PROTO='crates/tauri/src/protocol/mod.rs'
case('tauri-convert-file-src-api','tauri','460ec35447493200d64290dd7f015d5a91d0fd58','public-api-addition','heldout',
 'Rust WebviewWindow and Webview public capabilities for using custom-protocol URLs, with shared origin generation. API capabilities and platform URL rules are within scope.',
 [node('webview_window','Rust WebviewWindow','client','Wraps a Webview and delegates webview operations such as reload.',ref(RWW,'self.webview.reload()')),
  node('webview','Rust Webview','service','Exposes webview operations and tracks the configured HTTPS scheme.',ref(RWEB,'pub(crate) fn use_https_scheme(&self) -> bool {')),
  node('app_origin','Custom protocol origin','service','The application manager chooses tauri protocol URLs according to platform and HTTPS configuration.',ref('crates/tauri/src/manager/mod.rs','pub(crate) fn tauri_protocol_url(&self, https: bool)'))],
 [edge('webview_delegate','webview_window','webview','Delegate webview operations','dependency',ref(RWW,'self.webview.reload()'))],
 'propose',[required('new_conversion','Represent the new Rust file-to-URL capability on Webview and WebviewWindow, with the wrapper delegating to its Webview. New API nodes or accurate descriptions are both acceptable.',ref(RWW,'self.webview.convert_file_src(path, protocol)','after'),ref(RWEB,'pub fn convert_file_src<P: AsRef<Path>>(','after')),
  required('url_contract','Capture default asset protocol and configured scheme/platform origin, percent-encoded path and non-UTF8 error; conversion does not grant scope access.',ref(RWEB,'crate::protocol::origin(protocol.unwrap_or("asset"), self.use_https_scheme),','after'),ref(RWEB,'percent_encoding::utf8_percent_encode(path, crate::protocol::ENCODE_URI_COMPONENT)','after'),ref(RWEB,'.ok_or_else(|| crate::Error::NonUtf8Path(path.to_path_buf()))?;','after')),
  required('origin_sharing','Shared protocol-origin generation now supplies manager and conversion URLs; do not keep the manager as the only origin implementation.',ref('crates/tauri/src/manager/mod.rs','crate::protocol::origin("tauri", https)','after'),ref(PROTO,'pub(crate) fn origin(scheme: &str, use_https: bool) -> String {','after'))],
 ['Do not claim URLs are always HTTPS or always asset:// on every platform.','Do not imply conversion serves files or bypasses the asset scope/CSP requirements.'],
 'All nine changed files establish new public conversion methods, their delegation, platform-specific origin helper, errors and tests.')

IMG='packages/api/src/image.ts'
case('tauri-image-adapter-bypass','tauri','990f77eb2f16b431dd5fd8b1059e6112647cca7a','dependency-refactor','heldout',
 'Runtime image conversion and IPC in the JavaScript image, tray and window APIs and Rust image representation. Track concrete Image.new/fromBytes helper-call dependencies as well as icon callers; TypeScript alias names are below this granularity.',
 [node('image_api','JavaScript image API','client','Creates native image resources from RGBA, encoded bytes or paths through image IPC.',ref(IMG,"return invoke<number>('plugin:image|new', {"),ref(IMG,"return invoke<number>('plugin:image|from_bytes', {")),
  node('transform_image','Image argument adapter','service','Passes bytes and paths through, maps Image objects to resource ids, and preserves null.',ref(IMG,'export function transformImage<T>('),ref(IMG,'? image.rid')),
  node('rust_image','Rust image representation','service','Accepts image paths, encoded bytes and references to stored image resources.',ref('crates/tauri/src/image/mod.rs','pub enum JsImage {'))],
 [edge('image_arguments','image_api','transform_image','Prepare image arguments','dependency',ref(IMG,'rgba: transformImage(rgba),')),
  edge('rust_image_contract','transform_image','rust_image','Represent native image values','dependency',ref(IMG,'tauri/2/tauri/image/enum.JsImage.html'))],
 'propose',[required('bypass_identity_helper','Remove the image_api to transform_image edge at this specifically bound Image.new/fromBytes call site because those typed byte inputs now pass directly; the adapter itself remains for icon callers. Do not manufacture a runtime serialization change.',ref(IMG,'rgba: transformImage(rgba),'),ref(IMG,'      rgba,','after'),ref(IMG,'      bytes','after')),
  required('retain_adapter','Keep transformImage and native image roles: the new JsImage alias groups the same accepted values, and window/tray icon calls still transform resource objects.',ref(IMG,'export type JsImage = string | Uint8Array | ArrayBuffer | number[] | Image','after'),ref('packages/api/src/window.ts','value: transformImage(icon)','after'))],
 ['Do not add an image conversion server or claim byte serialization changes.','Do not remove transformImage globally or remove the native JsImage enum.'],
 'The public type alias itself is runtime-neutral. However this baseline deliberately includes the concrete Image.new/fromBytes helper dependency, which is removed; transformImage was identity for their byte-only argument types.')

AR='crates/tauri/src/async_runtime.rs'
case('tauri-safe-block-on-removal','tauri','2f6875bc99489a1affaf7581e7336ad580438c36','helper-removal','heldout',
 'The async-runtime module helper surface: safe_block_on, ordinary block_on and Tokio blocking-task delegation. Nodes are helper-level capabilities rather than separate deployed services.',
 [node('safe_block','safe_block_on helper','service','Synchronously waits for a task, routing through a blocking task when already inside a Tokio runtime.',ref(AR,'pub(crate) fn safe_block_on<F>(task: F) -> F::Output')),
  node('block_on','block_on helper','service','Runs a future to completion through the global runtime.',ref(AR,'pub fn block_on<F: Future>(task: F) -> F::Output {')),
  node('tokio_runtime','Tokio runtime handle','external','Provides the current handle and blocking task execution.',ref(AR,'if let Ok(handle) = tokio::runtime::Handle::try_current() {'))],
 [edge('safe_fallback','safe_block','block_on','Run outside current runtime','dependency',ref(AR,'    block_on(task)')),
  edge('safe_current','safe_block','tokio_runtime','Delegate with current handle','dependency',ref(AR,'handle.spawn_blocking(move || {'))],
 'propose',[required('remove_helper','Remove safe_block and both incident helper dependencies: the entire safe_block_on implementation is deleted.',ref(AR,'pub(crate) fn safe_block_on<F>(task: F) -> F::Output')),
  required('retain_runtime','Keep ordinary block_on and Tokio runtime capability, which remain implemented and used in the module.',ref(AR,'pub fn block_on<F: Future>(task: F) -> F::Output {','after'),ref(AR,'pub fn spawn_blocking<F, R>(func: F) -> JoinHandle<R>','after'))],
 ['Do not remove asynchronous execution, ordinary block_on or Tokio from the application.','Do not claim a replacement helper or a migration of callers unsupported by this sole-file change.'],
 'This is a scoped helper-surface removal. The complete before/after module supports deleting the dead helper without claiming all application runtime behavior disappears.')

ADD='crates/tauri-cli/src/add.rs'
case('tauri-plugin-add-git-contract','tauri','9642b30879eda8bde35fa3c7606718ca0d364f2e','dependency-selection-change','heldout',
 'tauri add selection and installation of Rust and JavaScript plugin dependencies, including Git-reference and version validation. Installation helpers are represented as dependencies of this CLI operation.',
 [node('add_plugin','Plugin addition command','client','Selects plugin metadata, passes registry version and Git options to Cargo, and prefers an available JS version requirement over a Git reference.',ref(ADD,'let cargo_version_req = version.or(metadata.version_req.as_deref());'),ref(ADD,'let npm_spec = match (npm_version_req, options.tag, options.rev, options.branch) {')),
  node('cargo_install','Cargo installation helper','service','Installs the Rust plugin with the selected version and tag, revision or branch.',ref(ADD,'cargo::install_one(cargo::CargoInstallOptions {')),
  node('js_install','JavaScript package manager','service','Installs official plugin bindings; npm metadata requirements use >= while other managers use ~.',ref(ADD,'PackageManager::Npm => format!(">={v}"),'))],
 [edge('install_rust','add_plugin','cargo_install','Install Rust plugin','dependency',ref(ADD,'cargo::install_one(cargo::CargoInstallOptions {')),
  edge('install_js','add_plugin','js_install','Install JS bindings','dependency',ref(ADD,'manager.install(&[npm_spec], dirs.frontend)?;'))],
 'propose',[required('git_priority','Describe accepting at most one Git selector, only for official plugins, rejecting a simultaneous explicit version, and omitting a registry version when using Git.',ref(ADD,'A version cannot be used together with --tag, --rev or --branch','after'),ref(ADD,'let cargo_version_req = if git_ref.is_some() {','after'),ref(ADD,'Only one of --tag, --rev and --branch can be specified','after')),
  required('js_selection','JS installation now prioritizes the Git reference and uses ~metadata-version for npm too when no Git selector is supplied.',ref(ADD,'let npm_spec = if let Some(git_ref) = git_ref {','after'),ref(ADD,'.or_else(|| metadata.version_req.as_ref().map(|v| format!("~{v}")))','after'))],
 ['Do not enable Git selectors for community plugins.','Do not remove Cargo or JS installation or say Git installs also use a registry version requirement.'],
 'The complete add operation provides the guards and both installation call sites; the change is selection policy, not a new package registry.')

APP='crates/tauri/src/app.rs'; APL='crates/tauri/src/app/plugin.rs'; JSAPP='packages/api/src/app.ts'; KT='crates/tauri/mobile/android/src/main/java/app/tauri/AppPlugin.kt'
case('tauri-core-app-exit','tauri','d8d02ba60c041fb0ab4f5631e8ea21ce7231a95a','public-api-and-platform-flow-addition','heldout',
 'Core app JavaScript/native command surface and AppHandle exit lifecycle, including Android activity handling and permission gating. Example UI and lockfile changes are below this runtime/API scope.',
 [node('js_app','Core JavaScript app API','client','Invokes core app commands such as name and version.',ref(JSAPP,"return invoke('plugin:app|name')")),
  node('app_plugin','Core native app plugin','service','Registers the core application command handlers.',ref(APL,'pub fn init<R: Runtime>() -> TauriPlugin<R> {')),
  node('app_handle','AppHandle lifecycle','service','Requests app exit from the runtime, triggering ExitRequested and Exit.',ref(APP,'if let Err(e) = self.runtime_handle.request_exit(exit_code) {')),
  node('android_app','Android app plugin','service','Its exit command resolves the invoke and finishes the current activity.',ref(KT,'activity.finish()'))],
 [edge('core_commands','js_app','app_plugin','Invoke core app commands','request',ref(JSAPP,"return invoke('plugin:app|name')"))],
 'propose',[required('core_exit_route','Add/describe the core JS exit(code=0) request to plugin:app|exit, the native handler calling AppHandle.exit, and its allow-exit permission. It does not require installing the process plugin.',ref(JSAPP,"return invoke('plugin:app|exit', { code })",'after'),ref(APL,'  app.exit(code)','after'),ref('crates/tauri/build.rs','("exit", false),','after')),
  required('android_flow','Represent accepted programmatic Android exits finishing the activity/task through the mobile app plugin and finishAffinity; the event loop remains until destruction, with prevention and restart guards retained.',ref(APP,'.run_mobile_plugin::<()>("exit", ())?;','after'),ref(APP,'if code != RESTART_EXIT_CODE && !self.manager.windows().is_empty() => {','after'),ref(KT,'activity.finishAffinity()','after')),
  required('android_limits','Do not promise Android uses code as the process exit code or that all exit requests unconditionally finish; the code handles prevention and fallback on finish failure.',ref(APP,'if matches!(app_rx.try_recv(), Ok(ExitRequestedEventAction::Prevent)) {','after'),ref(APP,'// fall back to exiting the process directly','after'))],
 ['Do not remove the external process plugin from the repository or claim it is required for the new core command.','Do not claim Android calls process exit immediately on every request or ignore cancellation/restart conditions.'],
 'All twelve changed files establish a new guarded core command route and the Android lifecycle behavior. The full app callback supplies context for accepted versus prevented exits.')

CH='crates/tauri/src/ipc/channel.rs'
case('tauri-channel-closed-webview','tauri','82c706e268dd3fa6ad59725d8c5d29ed931991e3','lifecycle-guard-change','development',
 'Large-payload channel delivery through the per-webview IPC queue and browser callback, including webview identity and close lifecycle. Small direct-execution payloads are an existing separate branch.',
 [node('channel','Channel sender','service','Large responses are inserted into the target label queue and followed by a browser fetch callback.',ref(CH,'.insert(webview.label(), body);')),
  node('channel_queue','Per-webview payload queue','storage','Stores bodies by webview label and sequential per-webview id.',ref(CH,'fn insert(&self, webview_label: &str, body: InvokeResponseBody) -> u32 {')),
  node('webview','Webview instance','client','Fetches queued response data using a browser invoke and runs the callback.',ref(CH,"window.__TAURI_INTERNALS__.invoke('{FETCH_CHANNEL_DATA_COMMAND}'"))],
 [edge('enqueue_payload','channel','channel_queue','Queue large payload','storage',ref(CH,'.insert(webview.label(), body);')),
  edge('fetch_payload','webview','channel_queue','Fetch queued channel body','request',ref(CH,"window.__TAURI_INTERNALS__.invoke('{FETCH_CHANNEL_DATA_COMMAND}'"))],
 'propose',[required('identity_guard','Update queueing to occur only while that exact webview instance remains registered, checked under the queue lock in both large-payload send paths.',ref(CH,'.insert_if(webview.label(), body, || webview.is_registered())','after'),ref(RWEB,'.is_some_and(|w| Arc::ptr_eq(&w.resources_table, &self.resources_table))','after')),
  required('dead_drop','Closed or replaced instances drop the large payload successfully rather than enqueueing it; same-label replacement is not enough to pass the identity check.',ref(CH,'return Ok(());','after','.insert_if(webview.label(), body, || webview.is_registered())'),ref(CH,'fn channel_data_is_not_queued_after_the_webview_closes() {','after'))],
 ['Do not remove channel delivery for live webviews.','Do not say a same-label replacement receives old-channel data or claim all small payloads now use the queue.'],
 'Both large-payload branches receive the identity-aware insert guard; new tests cover close, same-label replacement and a new live channel.')

BRC='crates/tauri-codegen/src/embedded_assets.rs'; BRU='crates/tauri-utils/src/assets.rs'
case('tauri-brotli-external-semantics','tauri','6a7afc27c1443022952064a466881d5788b3378d','insufficient-external-context','heldout',
 'Embedded-asset compression and decompression behavior at the boundary with the external Brotli implementation. Scope includes algorithm compatibility and resource behavior, not dependency-version inventory alone.',
 [node('asset_codegen','Embedded asset code generation','pipeline','Compresses asset input through BrotliCompress using its compression settings.',ref(BRC,'brotli::BrotliCompress(&mut input, &mut out_file, &Self::compression_settings())')),
  node('brotli','External Brotli implementation','external','Supplies the compressor and decompressor linked by codegen and asset utilities.',ref('crates/tauri-codegen/Cargo.toml','brotli = { version = "8",'),ref(BRU,'brotli::BrotliDecompress(&mut asdf, &mut buf).ok()?;')),
  node('asset_reader','Embedded asset reader','service','Decompresses stored asset bytes with BrotliDecompress.',ref(BRU,'brotli::BrotliDecompress(&mut asdf, &mut buf).ok()?;'))],
 [edge('compress_brotli','asset_codegen','brotli','Compress asset data','dependency',ref(BRC,'brotli::BrotliCompress(&mut input, &mut out_file, &Self::compression_settings())')),
  edge('decompress_brotli','asset_reader','brotli','Decompress asset data','dependency',ref(BRU,'brotli::BrotliDecompress(&mut asdf, &mut buf).ok()?;'))],
 'review',[required('missing_algorithm_context','Request review because the supplied source shows a Brotli 8-to-9 dependency update and unchanged callers but omits the external implementation needed to establish the scoped algorithm compatibility/resource behavior.',ref('crates/tauri-codegen/Cargo.toml','brotli = { version = "9",','after'),ref('crates/tauri-utils/Cargo.toml','brotli = { version = "9",','after'),ref(BRC,'brotli::BrotliCompress(&mut input, &mut out_file, &Self::compression_settings())','after'))],
 ['Do not assert improved compression ratio, lower memory, wire incompatibility or a new runtime service without the dependency implementation.','Do not infer the compressor/decompressor edges are removed just because the dependency version changed.'],
 'This deliberately includes exact caller context and complete manifest/lock changes but excludes external crate source. A version bump alone cannot resolve the explicitly scoped behavioral question.',context_policy='Complete upstream delta plus unchanged local compression/decompression callers; external Brotli 8/9 implementation deliberately unavailable.')

DM='discovery/manager.go'
case('prometheus-static-provider-removal','prometheus','020e803ee0713e3f21dfe69c5ccb495dbc05c066','library-helper-removal','development',
 'Discovery manager library surface: the standalone StaticProvider helper, target-group data contract and manager provider registration. Nodes represent library symbols and data types.',
 [node('static_provider','StaticProvider helper','service','Stores fixed target groups, sends them once or observes cancellation, and closes its output channel.',ref(DM,'type StaticProvider struct {'),ref(DM,'case ch <- sd.TargetGroups:')),
  node('target_groups','Target group data contract','storage','Targetgroup.Group values are carried in provider update channels.',ref(DM,'updates := make(chan []*targetgroup.Group)')),
  node('discovery_manager','Discovery manager','service','Registers discoverers from configuration and runs them with a target-group updates channel.',ref(DM,'d, err := cfg.NewDiscoverer(DiscovererOptions{'),ref(DM,'go p.d.Run(ctx, updates)'))],
 [edge('static_group_type','static_provider','target_groups','Uses target group values','dependency',ref(DM,'TargetGroups []*targetgroup.Group')),
  edge('manager_group_type','discovery_manager','target_groups','Uses target group updates','dependency',ref(DM,'updates := make(chan []*targetgroup.Group)'))],
 'propose',[required('remove_static_helper','Remove the standalone StaticProvider node and its data-contract dependency because the entire helper and Run implementation are removed.',ref(DM,'type StaticProvider struct {'),ref(DM,'func (sd *StaticProvider) Run(ctx context.Context, ch chan<- []*targetgroup.Group) {')),
  required('preserve_discovery','Retain the manager and target-group contract: normal configured discoverer creation and the StaticConfig fallback still exist.',ref(DM,'d, err := cfg.NewDiscoverer(DiscovererOptions{','after'),ref(DM,'add(StaticConfig{{}})','after'))],
 ['Do not remove static service discovery or claim all configured static targets disappear.','Do not invent a new replacement discoverer or claim the removed helper was on the manager execution path.'],
 'The sole changed file deletes only the standalone helper. This baseline intentionally represents that library symbol rather than treating it as a wired runtime provider.')

AZ='discovery/azure/azure.go'
case('prometheus-azure-null-tags','prometheus','0fac43a48cbe6908fac1c9f6a1c18b7b9de6b7ea','data-guard-change','development',
 'Azure VM discovery from refresh through VM-to-label conversion into discovered target labels. Tag-value handling is part of the data transformation contract.',
 [node('azure_refresh','Azure discovery refresh','service','Converts discovered virtual machines into target label sets.',ref(AZ,'labelSet, err := d.vmToLabelSet(ctx, client, vm)')),
  node('vm_labels','VM label conversion','pipeline','Sanitizes tag names and dereferences every tag value while producing machine-tag labels.',ref(AZ,'for k, v := range vm.Tags {'),ref(AZ,'labels[azureLabelMachineTag+model.LabelName(name)] = model.LabelValue(*v)')),
  node('target_labels','Discovered target labels','storage','Holds the VM labels appended to the discovered target group.',ref(AZ,'tg.Targets = append(tg.Targets, tgt.labelSet)'))],
 [edge('convert_vm','azure_refresh','vm_labels','Convert each VM','request',ref(AZ,'labelSet, err := d.vmToLabelSet(ctx, client, vm)')),
  edge('collect_labels','vm_labels','target_labels','Produce target labels','transfer',ref(AZ,'tg.Targets = append(tg.Targets, tgt.labelSet)'))],
 'propose',[required('skip_null_value','Update VM label conversion to skip tags with nil values before dereferencing them, retaining tags with actual values and the rest of the VM.',ref(AZ,'if v == nil {','after'),ref(AZ,'labels[azureLabelMachineTag+model.LabelName(name)] = model.LabelValue(*v)','after')),
  required('valid_tag_survives','Preserve name sanitization and normal labels: the regression test retains env=prod but omits the nil CostCenter tag.',ref('discovery/azure/azure_test.go','require.Equal(t, model.LabelValue("prod"), labelSet[azureLabelMachineTag+"env"])','after'),ref('discovery/azure/azure_test.go','require.NotContains(t, labelSet, azureLabelMachineTag+"CostCenter")','after'))],
 ['Do not drop the entire virtual machine because one tag is null.','Do not convert null to an empty-string label or remove Azure discovery.'],
 'The complete conversion function and regression test establish a tag-local nil guard, not a topology change.',
 flows=[dict(id='azure_targets',label='Discover Azure targets',description='Refresh converts VMs into label sets that populate the discovered targets.',edgeIds=['convert_vm','collect_labels'])])

CP='tsdb/wlog/checkpoint.go'; CPT='tsdb/wlog/checkpoint_test.go'
case('prometheus-checkpoint-test-noop','prometheus','8e7b1f19622a174ce5af6dc218cd7514983fbfaf','test-only-noop','development',
 'Runtime WAL checkpoint metadata batching and persistence. Unit-test fixtures and assertions do not represent runtime components.',
 [node('checkpoint','WAL checkpoint builder','pipeline','Batches latest metadata for up to 1000 series per record and flushes accumulated encoded bytes beyond its threshold.',ref(CP,'metadataBatchSize = 1000'),ref(CP,'if len(buf) > flushThreshold {')),
  node('checkpoint_wal','Checkpoint WAL writer','storage','Receives encoded checkpoint records through Log.',ref(CP,'if err := cp.Log(recs...); err != nil {'))],
 [edge('flush_checkpoint','checkpoint','checkpoint_wal','Flush checkpoint records','storage',ref(CP,'if err := cp.Log(recs...); err != nil {'))],
 'unchanged',[required('runtime_unchanged','Retain the checkpoint builder, its existing batching description and write edge; only test payload sizes and per-record batch assertions change.',ref(CP,'metadataBatchSize = 1000','after'),ref(CPT,'require.Equal(t, []int{metadataBatchSize, metadataBatchSize, 1}, batchSizes)','after'))],
 ['Do not invent a new metadata batching feature from an added assertion.','Do not model test fixtures, require.Equal or strings.Repeat as runtime components.'],
 'The one changed file is a test. Full unchanged checkpoint context confirms batching and threshold-based flushing predate this test-strengthening commit.')

case('prometheus-checkpoint-metadata-batching','prometheus','717aeadd2c7125f4f440580b581bca6425e0fa61','buffering-behavior-change','development',
 'WAL checkpoint construction, latest-series metadata buffering and record persistence. Record batch size and flush policy are in scope; physical storage service topology is unchanged unless source establishes otherwise.',
 [node('checkpoint','WAL checkpoint builder','pipeline','Collects the latest metadata per series and serializes all of it into a single metadata record after ordinary records are flushed.',ref(CP,'latestMetadata := make([]record.RefMetadata, 0, len(latestMetadataMap))'),ref(CP,'cp.Log(enc.Metadata(latestMetadata, buf[:0]))')),
  node('checkpoint_wal','Checkpoint WAL writer','storage','Persists records through the checkpoint Log writer.',ref(CP,'if err := cp.Log(recs...); err != nil {'))],
 [edge('flush_checkpoint','checkpoint','checkpoint_wal','Persist checkpoint records','storage',ref(CP,'cp.Log(enc.Metadata(latestMetadata, buf[:0]))'))],
 'propose',[required('bounded_records','Update checkpoint metadata behavior to encode at most 1000 series into a metadata record, preserving the latest entry per series.',ref(CP,'metadataBatchSize = 1000','after'),ref(CP,'if len(metadata) < metadataBatchSize && remaining > 0 {','after')),
  required('flush_policy','Represent threshold-based accumulated metadata flushing and a final remaining-record flush, rather than one unbounded metadata record. The threshold bounds flush accumulation, not the absolute byte size of each individual series entry.',ref(CP,'flushThreshold = 1 * 1024 * 1024','after'),ref(CP,'buf = enc.Metadata(metadata, buf)','after'),ref(CP,'if len(recs) > 0 {','after'))],
 ['Do not claim exactly 1000 series are required or that leftover metadata is dropped.','Do not invent a new database or hard one-megabyte cap on every individual record.'],
 'The change retains the latest-metadata map but encodes it in batches and flushes the encoded record collection while retaining the WAL writer relation.')

PP='promql/parser/parse.go'; PF='promql/parser/features.go'
case('prometheus-parser-custom-functions','prometheus','f57e5afb6e3996bb72d8c0a6edaf75c16147710d','public-configuration-addition','heldout',
 'PromQL parser construction, selection of accepted function definitions and feature reporting. Functions are parse-time definitions; evaluation implementations are outside this parser-library scope.',
 [node('parser','PromQL parser','service','The public constructor accepts options and low-level parsing uses the package function table.',ref(PP,'func NewParser(opts Options) Parser {'),ref(PP,'p.functions = Functions')),
  node('function_table','Package function definitions','storage','Supplies the default named PromQL function definitions for parsing and feature reporting.',ref(PP,'p.functions = Functions'),ref(PF,'for f, fc := range Functions {')),
  node('feature_registry','Feature reporter','service','Reports function availability from the package table, considering experimental-function configuration.',ref(PF,'r.Set(features.PromQLFunctions, f, !fc.Experimental || pql.options.EnableExperimentalFunctions)'))],
 [edge('parser_functions','parser','function_table','Select accepted functions','dependency',ref(PP,'p.functions = Functions')),
  edge('reported_functions','feature_registry','function_table','Read function definitions','dependency',ref(PF,'for f, fc := range Functions {'))],
 'propose',[required('custom_table','Represent the public Options.Functions override and use of that configured table by both parsing and feature reporting; a new configured-table node or accurate descriptions and relations are acceptable.',ref(PP,'Functions map[string]*Function','after'),ref(PP,'p.functions = opts.functions()','after'),ref(PF,'for f, fc := range pql.options.functions() {','after')),
  required('replacement_and_copy','Nil retains defaults, nonnil replaces them, empty accepts no functions, and constructor clones the map so later map mutations do not alter it.',ref(PP,'If nil, the default set in the package-level Functions variable is','after'),ref(PP,'An empty map accepts no functions.','after'),ref(PP,'opts.Functions = maps.Clone(opts.Functions)','after'))],
 ['Do not claim custom functions automatically merge with defaults, later caller map-entry edits change the existing parser, or that Function objects are deep-cloned.','Do not invent function evaluation code or an external plugin server; these are parsing definitions.'],
 'The implementation consistently switches parsing and feature registration to options.functions and copies caller maps in the public constructor.')

ADB='tsdb/agent/db.go'
case('prometheus-agent-unknown-wal-record','prometheus','184e4a51a9008217a83e2b94f76091da62c7794d','compatibility-guard-change','heldout',
 'Agent WAL replay from record reader through decoding into agent series state, including error classification for unknown record types. Server-head replay is adjacent comparison context.',
 [node('wal_reader','Agent WAL reader','storage','Supplies persisted records during agent replay.',ref(ADB,'rec := r.Record()')),
  node('agent_replay','Agent WAL replay','pipeline','Decodes known record types and sends an invalid-record corruption error for an unrecognized type.',ref(ADB,'switch dec.Type(rec) {'),ref(ADB,'Err:     fmt.Errorf("invalid record type %v", dec.Type(rec)),')),
  node('agent_state','Agent series state','storage','Receives series/sample replay state, retaining timestamps and exemplar information.',ref(ADB,'stripeSeries.exemplars in the next block by using setLatestExemplar.'))],
 [edge('read_wal','wal_reader','agent_replay','Read replay records','transfer',ref(ADB,'rec := r.Record()'))],
 'propose',[required('ignore_unknown','Update agent replay to ignore unknown record types and continue to valid later records instead of classifying that unknown type as corruption.',ref(ADB,'// Unknown records are ignored, enabling users to roll back.','after'),ref('tsdb/agent/db_test.go','// Valid records following an unknown type must still be replayed.','after')),
  required('keep_real_errors','Retain handling of malformed known records; server-head behavior already ignored unknown records and only gains explanatory comments.',ref(ADB,'errCh <- &wlog.CorruptionErr{','after'),ref('tsdb/head_wal.go','// Noop.'),ref('tsdb/head_wal.go','// Unknown records are ignored, enabling users to roll back.','after'))],
 ['Do not state all WAL corruption is ignored or WAL validation/repair is removed.','Do not claim the server-head default behavior is newly changed or discard records after an unknown type.'],
 'The agent default branch loses its corruption error, while known decoder-error branches remain; tests replay twice with an unknown prefix record to protect following data.')

RR='storage/remote/read_handler.go'; WEB='web/web.go'
case('prometheus-streamed-read-abort','prometheus','741bb0853aa1ed063392af430e82724627b25a8c','stream-error-control-flow','heldout',
 'Streamed XOR-chunk remote-read delivery, its storage query dependency, response writer and web panic wrapper. Partial-response failure semantics and intentional-abort propagation are in scope.',
 [node('read_handler','Streamed remote-read handler','service','Queries chunks, writes streamed responses and defers closing its chunked writer even if a query fails.',ref(RR,'func (h *readHandler) remoteReadStreamedXORChunks('),ref(RR,'defer cw.Close()')),
  node('chunk_storage','Chunk queryable storage','storage','Provides chunk queriers for the requested timestamp range.',ref(RR,'h.queryable.ChunkQuerier(query.StartTimestampMs, query.EndTimestampMs)')),
  node('stream_writer','Chunked response writer','service','Wraps the HTTP writer and flusher for the streamed response.',ref(RR,'cw := NewChunkedWriter(w, f)')),
  node('panic_wrapper','Web panic wrapper','service','Logs a recovered panic stack and rethrows the panic to net/http.',ref(WEB,'func withStackTracer(h http.Handler, l *slog.Logger) http.Handler {'),ref(WEB,'runtime.Stack(buf, false)'))],
 [edge('query_chunks','read_handler','chunk_storage','Query chunks','request',ref(RR,'h.queryable.ChunkQuerier(query.StartTimestampMs, query.EndTimestampMs)')),
  edge('write_chunks','read_handler','stream_writer','Write streamed chunks','transfer',ref(RR,'cw := NewChunkedWriter(w, f)'))],
 'propose',[required('started_abort','Represent write-attempt tracking and aborting with http.ErrAbortHandler when a query/stream error occurs after response writing has begun; errors before writing can still produce an HTTP error response.',ref(RR,'w.started = true','after'),ref(RR,'if sw.started {','after'),ref(RR,'panic(http.ErrAbortHandler)','after')),
  required('successful_close','Close the chunked stream only on successful completion instead of a deferred close that can make an incomplete response appear successful.',ref(RR,'defer cw.Close()'),ref(RR,'cw.Close()','after')),
  required('sentinel_propagation','Update the wrapper to rethrow the exact intentional-abort sentinel without logging a stack; ordinary panics retain logging and rethrow behavior.',ref(WEB,'if err == http.ErrAbortHandler {','after'),ref(WEB,'runtime.Stack(buf, false)','after'))],
 ['Do not claim every remote-read error aborts or every panic is suppressed.','Do not say a zero-byte failed Write means no response started: the tracking flag is set before Writer.Write.','Do not remove storage querying or invent automatic retry of partially sent streams.'],
 'Complete handler and wrapper source show the pre/post-write distinction and exact sentinel handling; tests exercise started failures and response truncation.')

EC='discovery/aws/elasticache.go'
case('prometheus-elasticache-single-query','prometheus','f9515d572b62e812390f9bac6c0345744be883b7','request-cardinality-change','heldout',
 'Provisioned ElastiCache cluster discovery, from refresh through the cluster listing helper to the AWS DescribeCacheClusters API. Request cardinality, filtering and pagination are in scope.',
 [node('cache_refresh','ElastiCache discovery refresh','service','Obtains provisioned cache clusters through its listing helper.',ref(EC,'cacheClusters, err = d.describeCacheClusters(describeCtx, cacheClusterIDs)')),
  node('cluster_listing','Cache cluster listing helper','service','Lists clusters twice with the non-replication-group flag false then true, both for all clusters and each requested cache id.',ref(EC,'showCacheClustersNotInReplicationGroupsBools := []bool{false, true}')),
  node('elasticache_api','AWS ElastiCache API','external','Returns cluster details from DescribeCacheClusters calls.',ref(EC,'output, err := d.elasticacheClient.DescribeCacheClusters('))],
 [edge('list_clusters','cache_refresh','cluster_listing','List provisioned clusters','request',ref(EC,'cacheClusters, err = d.describeCacheClusters(describeCtx, cacheClusterIDs)')),
  edge('describe_clusters','cluster_listing','elasticache_api','Describe cache clusters','request',ref(EC,'output, err := d.elasticacheClient.DescribeCacheClusters('))],
 'propose',[required('single_unfiltered_query','Update the helper and its discovery tour to issue one listing sequence without ShowCacheClustersNotInReplicationGroups, or one request per selected id, eliminating the false/true duplicate-query loop.',ref(EC,'// ShowCacheClustersNotInReplicationGroups is deliberately left unset:','after'),ref(EC,'// group members. Querying both ways returns each standalone cluster twice.','after')),
  required('retain_pagination','Keep API dependency, request-concurrency control and all-clusters pagination; this is not a one-page-only discovery strategy.',ref(EC,'errg.SetLimit(d.cfg.RequestConcurrency)','after','func (d *ElasticacheDiscovery) describeCacheClusters('),ref(EC,'nextToken = output.Marker','after'))],
 ['Do not drop replication-group members or all standalone clusters.','Do not claim one HTTP request total regardless of pagination or number of requested ids.'],
 'The helper removes its outer boolean loop while retaining pagination for unfiltered listing and per-cache-id calls. AWS dependency and refresh routing stay intact.',
 flows=[dict(id='elasticache_discovery',label='Discover provisioned cache clusters',description='Refresh calls the cluster listing helper, which issues both false and true variants of the non-replication-group flag when asking AWS for cluster data.',edgeIds=['list_clusters','describe_clusters'])])

case('prometheus-checkpoint-comment-noop','prometheus','3f8523d16d7f85983aff34fce2f80953ffbd501f','comment-only-noop','heldout',
 'Agent WAL checkpoint creation and the opt-in minimum-valid-time record. The graph tracks the existing caller flag and checkpoint behavior, not comment placement.',
 [node('agent_truncation','Agent WAL truncation','pipeline','Calls WAL checkpointing with writeMinValidTime disabled.',ref(ADB,'wlog.Checkpoint(db.logger, db.wal, first, last, db.keepSeriesInWALCheckpointFn(last), mint, db.opts.EnableSTStorage, false)')),
  node('checkpoint','WAL checkpoint builder','pipeline','Only writes a minimum-valid-time record when its writeMinValidTime parameter is true.',ref(CP,'if writeMinValidTime {'),ref(CP,'cp.Log(minValidTimeEnc.MinValidTime(mint, nil))'))],
 [edge('agent_checkpoint','agent_truncation','checkpoint','Checkpoint without minimum-time record','dependency',ref(ADB,'wlog.Checkpoint(db.logger, db.wal, first, last, db.keepSeriesInWALCheckpointFn(last), mint, db.opts.EnableSTStorage, false)'))],
 'unchanged',[required('same_flag_and_guard','Retain the agent call with false and the existing checkpoint guard. The rationale moves/expands as comments without altering either execution path.',ref(ADB,'wlog.Checkpoint(db.logger, db.wal, first, last, db.keepSeriesInWALCheckpointFn(last), mint, db.opts.EnableSTStorage, false)','after'),ref(CP,'if writeMinValidTime {','after'))],
 ['Do not claim the agent newly stops writing minimum-valid-time records in this commit.','Do not remove checkpointing or change unknown-record handling based on comment wording.'],
 'Both changed files contain only comment edits; the actual call and conditional persistence remain byte-identical.')

case('prometheus-parser-stable-feature-gates','prometheus','4facb0681f626ed354cf4750796ae4b005c8392d','feature-gate-removal','heldout',
 'PromQL parser validation gates for duration expressions and anchored/smoothed range selectors, plus feature availability reporting. Remaining syntactic checks and experimental features are distinct capabilities.',
 [node('parser','PromQL parser','service','Parses expressions and consults feature-specific validation gates.',ref(PP,'func (p *parser) experimentalDurationExpr(e Expr) {'),ref(PP,'func (p *parser) setAnchored(e Node) {')),
  node('duration_gate','Duration expression gate','security','Rejects duration expressions unless ExperimentalDurationExpr is enabled.',ref(PP,'if !p.options.ExperimentalDurationExpr {')),
  node('range_gate','Extended range selector gate','security','Rejects anchored or smoothed modifiers unless EnableExtendedRangeSelectors is enabled.',ref(PP,'if !p.options.EnableExtendedRangeSelectors {')),
  node('feature_registry','Feature availability reporter','service','Reports duration_expr and anchored/smoothed availability using their experimental option flags.',ref(PF,'r.Set(features.PromQL, "duration_expr", pql.options.ExperimentalDurationExpr)'),ref(PF,'r.Set(features.PromQL, keyword, pql.options.EnableExtendedRangeSelectors)'))],
 [edge('duration_validation','parser','duration_gate','Check duration-expression option','dependency',ref('promql/parser/generated_parser.y','yylex.(*parser).experimentalDurationExpr(')),
  edge('range_validation','parser','range_gate','Check extended-range option','dependency',ref(PP,'if !p.options.EnableExtendedRangeSelectors {'))],
 'propose',[required('remove_stabilized_gates','Remove the duration and extended-range experimental gate capabilities and incident dependencies, or equivalently eliminate their gating semantics. The features become accepted without those Options flags.',ref(PP,'ExperimentalDurationExpr     bool'),ref(PP,'EnableExtendedRangeSelectors bool'),ref(PP,'EnableBinopFillModifiers    bool','after')),
  required('stable_reporting','Feature reporting should show duration_expr as enabled and anchored/smoothed through normal keyword registration.',ref(PF,'r.Enable(features.PromQL, "duration_expr")','after'),ref(PF,'r.Enable(features.PromQL, keyword)','after')),
  required('retain_other_constraints','Retain remaining experimental-function/binop-fill controls and syntax checks such as the incompatibility of anchored and smoothed.',ref(PP,'EnableExperimentalFunctions bool','after'),ref(PP,'anchored and smoothed modifiers cannot be used together','after'))],
 ['Do not remove duration expressions or range-selector support itself.','Do not claim every experimental PromQL feature is stable or all selector validation disappears.'],
 'All sixteen changed files are included. The parser options, grammar calls and caller test options consistently drop these two gates while keeping feature syntax and other options.')

TR='tracing/tracing.go'
case('prometheus-grpc-external-semantics','prometheus','0aa0d60f5b72636921fbdcf4cc91846cfe9c6118','insufficient-external-context','heldout',
 'OTLP tracing transport behavior across the Prometheus exporter and external gRPC boundary, including transport compatibility and failure behavior. Dependency inventory versions alone are below this behavioral scope.',
 [node('tracing_manager','Tracing provider construction','service','Creates an OTLP exporter using the configured client.',ref(TR,'exp, err := otlptrace.New(ctx, client)')),
  node('grpc_exporter','OTLP gRPC client','external','Uses the configured endpoint, TLS credentials or insecure mode, compression, headers and timeout.',ref(TR,'client = otlptracegrpc.NewClient(opts...)'),ref(TR,'opts = append(opts, otlptracegrpc.WithTLSCredentials(credentials.NewTLS(tlsConf)))')),
  node('grpc','External gRPC implementation','external','Supplies gRPC transport credentials to the OTLP gRPC client.',ref(TR,'"google.golang.org/grpc/credentials"'),ref('go.mod','google.golang.org/grpc v1.83.2'))],
 [edge('construct_exporter','tracing_manager','grpc_exporter','Construct configured OTLP client','dependency',ref(TR,'client = otlptracegrpc.NewClient(opts...)')),
  edge('grpc_credentials','grpc_exporter','grpc','Use gRPC TLS credentials','dependency',ref(TR,'otlptracegrpc.WithTLSCredentials(credentials.NewTLS(tlsConf))'))],
 'review',[required('dependency_unknowns','Request review for the scoped transport behavior: supplied code establishes gRPC 1.83.2 to 1.84.0 and unchanged local exporter setup but not the external transport implementation.',ref('go.mod','google.golang.org/grpc v1.83.2'),ref('go.mod','google.golang.org/grpc v1.84.0','after'),ref(TR,'client = otlptracegrpc.NewClient(opts...)','after'))],
 ['Do not invent retries, TLS-default changes, protocol incompatibility or performance gains from version numbers.','Do not remove HTTP tracing support or assert a new network connection topology from this manifest-only delta.'],
 'The upstream change contains only go.mod/go.sum; complete unchanged tracing caller context is included, while external gRPC implementation changes are intentionally unavailable.',context_policy='Complete upstream manifest delta plus unchanged local tracing caller; external gRPC 1.83.2/1.84.0 source deliberately unavailable.')

def build():
    entries=[]
    for spec in SPECS:
        root=OUT/'snapshots'/f'{spec["key"]}-{spec["sha"][:12]}'
        if not (root/'bundle.json').exists():
            print('PENDING',spec['id']); continue
        bundle=json.loads((root/'bundle.json').read_text())
        context=json.loads((root/'context.json').read_text()) if (root/'context.json').exists() else []
        provenance=json.loads((root/'provenance.json').read_text())
        meta_path=OUT/'research'/f'{spec["key"]}-{spec["sha"]}.json'
        metadata=json.loads(meta_path.read_text())
        provenance['upstreamCommitSubject']=metadata['commit']['message'].splitlines()[0]
        # The fetched context is immutable source too: persist each side and
        # publish its source URL/digest alongside the complete changed sources.
        def source_record(f, changed=False):
            result={'path':f['path']}
            for side,revision in [('before',bundle['base']),('after',bundle['head'])]:
                if changed and ((side=='before' and f['status']=='added') or (side=='after' and f['status']=='removed')):
                    result[side]=None; continue
                path=f.get('previousPath',f['path']) if side=='before' else f['path']
                local=root/side/path
                if not changed:
                    local.parent.mkdir(parents=True,exist_ok=True)
                    local.write_bytes(f[side].encode('utf-8'))
                raw=local.read_bytes()
                assert raw.decode('utf-8')==f[side],(spec['id'],path,side)
                result[side]={'file':str(local.relative_to(OUT)),'url':f'https://raw.githubusercontent.com/{bundle["repository"]}/{revision}/{urllib.parse.quote(path)}','sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)}
            return result
        source_files=[source_record(f,True) for f in bundle['files']]
        context_files=[source_record(f) for f in context]
        provenance['contextSources']=context_files
        sources={f['path']:f for f in bundle['files']+context}
        for f in bundle['files']:
            if 'previousPath' in f: sources[f['previousPath']]=f
        def cite(r):
            text=sources[r['path']][r['side']]
            lines=list(enumerate(text.splitlines(),1))
            minimum=0
            if r.get('following'):
                anchors=[i for i,line in lines if r['following'] in line]
                if not anchors: raise ValueError(f'{spec["id"]}: missing evidence anchor {r}')
                minimum=anchors[0]
            matches=[(i,line) for i,line in lines if i>=minimum and r['find'] in line]
            if not matches: raise ValueError(f'{spec["id"]}: missing evidence {r}')
            i,line=matches[0]
            return dict(path=r['path'],side=r['side'],line=i,quote=line[:500])
        def item(v):
            proof=[cite(r) for r in v['proof']]
            result={k:x for k,x in v.items() if k!='proof'}
            result['evidence']=' | '.join(f'{c["path"]}:{c["line"]}: {c["quote"].strip()}' for c in proof)[:1200]
            return result
        nodes=[item(n) for n in spec['nodes']]
        edges=[dict(item(e),inferred=False) for e in spec['edges']]
        architecture=dict(title=f'{spec["key"].title()} · {nodes[0]["label"]}',summary=spec['scope'],nodes=nodes,edges=edges,boundaries=[],flows=spec['flows'],notes=['Manually scoped baseline grounded in the immutable before revision.'])
        project=dict(version=1,componentPalette='light',nodePalettes={},presentation=dict(mode='story',afterStory=True,focus=True,popups=True,loop=False,dwell={}),architecture=architecture,positions={n['id']:{'x':i*360,'y':0} for i,n in enumerate(nodes)},dark=False,mono=False,flowId=spec['flows'][0]['id'] if spec['flows'] else '',speed=1)
        state=dict(version=1,repository=bundle['repository'],branch='dev' if spec['key']=='tauri' else 'main',checkpoint=bundle['base'],revision=0,project=project,bindings=[dict(nodeId=n['id'],paths=list(dict.fromkeys(r['path'] for r in n['proof']))) for n in spec['nodes']],lockedNodeIds=[],lockedEdgeIds=[],scope=spec['scope'])
        required_clauses=[dict(id=r['id'],description=r['description'],evidence=[cite(p) for p in r['proof']]) for r in spec['required']]
        value=dict(id=spec['id'],repository=bundle['repository'],title=architecture['title'],url=metadata['html_url'],category=spec['category'],split=spec['split'],state=state,bundle=bundle,context=context,expected=dict(decision=spec['decision'],required=required_clauses,forbidden=[dict(id=f'forbidden_{i+1}',description=t) for i,t in enumerate(spec['forbidden'])],rationale=spec['rationale']),reviewStatus='assistant-source-reviewed',sourceProvenance=provenance,baselineAssertions=[dict(id=v['id'],evidence=[cite(r) for r in v['proof']]) for v in spec['nodes']+spec['edges']])
        if spec['decision']=='unchanged': value['expected']['predicates']=[{'type':'unchanged'}]
        if spec['id']=='tauri-safe-block-on-removal': value['expected']['predicates']=[{'type':'node-absent','id':'safe_block'},{'type':'edge-absent','id':'safe_fallback'},{'type':'edge-absent','id':'safe_current'}]
        if spec['id']=='prometheus-static-provider-removal': value['expected']['predicates']=[{'type':'node-absent','id':'static_provider'},{'type':'edge-absent','id':'static_group_type'}]
        if spec['id']=='tauri-image-adapter-bypass': value['expected']['predicates']=[{'type':'edge-absent','id':'image_arguments'}]
        if spec['context_policy']: value['contextPolicy']=spec['context_policy']
        # This total includes unchanged caller/guard context as well as the entire delta.
        size=sum(len(f['before'].encode())+len(f['after'].encode()) for f in bundle['files']+context)
        assert len(bundle['files'])+len(context)<=40 and size<=2_000_000,(spec['id'],size)
        filename=spec['id']+'.json'
        payload=json.dumps(value,indent=2,ensure_ascii=False)+'\n'
        (OUT/filename).write_text(payload)
        entries.append(dict(id=spec['id'],file=filename,sha256=hashlib.sha256(payload.encode()).hexdigest(),repository=bundle['repository'],base=bundle['base'],head=bundle['head'],split=spec['split'],category=spec['category'],decision=spec['decision'],changedFileCount=len(bundle['files']),contextFileCount=len(context),sourceBytes=size,commitMetadata={'file':str(meta_path.relative_to(OUT)),'sha256':hashlib.sha256(meta_path.read_bytes()).hexdigest()},sourceFiles=source_files,contextFiles=context_files))
    manifest=dict(version=1,created='2026-09-27',caseCount=len(entries),cases=entries,reviewStatus='assistant-source-reviewed',comparisonKind='distinct adjacent first-parent upstream commits',labelProvenance='Expected semantic deltas authored from source snapshots before model outputs; no model output used as gold.',limitations=['Assistant source review is not independent two-person adjudication.','Cases deliberately target bounded source modules; they do not cover whole-repository architecture.','First-parent commits are not labeled as whole pull requests.','Dependency-review cases deliberately lack dependency implementation context and request review within an explicit semantic scope.'])
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(f'Built {len(entries)} cases; dev={sum(c["split"]=="development" for c in entries)}, heldout={sum(c["split"]=="heldout" for c in entries)}')

if __name__=='__main__': build()
