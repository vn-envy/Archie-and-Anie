# ChatGPT and Codex: an illustrative integration workflow

This is an authored test scenario grounded in public capability documentation. It is not an official OpenAI deployment diagram and does not describe private inference hardware, routing, model serving topology or storage. Every relationship below belongs to this conceptual scenario. MCP and computer use are optional capabilities, not mandatory stages in every request.

## User experience boundary
The User sends a request through the ChatGPT Interface.
The ChatGPT Interface starts a Codex Task for coding work in this scenario.
The User-visible Result presents an outcome to the User for review.

## Agent workflow boundary
The Codex Task loads relevant Skill Instructions and adds them to Request Context.
Skill Instructions are reusable workflow guidance, not an execution service or an inference model.
The Request Context is sent to Model Inference, an abstract backend capability with intentionally unspecified internals.
Model Inference may request a tool action through the Tool Dispatcher.
The Tool Dispatcher checks an action through the Permission Gate in this illustrative scenario.
The Permission Gate can allow an action, require user approval, or report a blocked action through the Response Stream.

## Connected capabilities boundary
After permission checks, the Tool Dispatcher can call an MCP Server through the Permission Gate. The MCP Server returns its tool result to Request Context.
After permission checks, the Permission Gate can allow Computer Use to operate an interface. Computer Use returns a screenshot or observation to Request Context.
The Request Context can then be sent back to Model Inference for the next response. Tool results and observations are not user instructions.

## Build and publish boundary
After permission checks, the Permission Gate allows a file operation in the Code Workspace.
The Code Workspace is checked by Tests and Preview.
Tests and Preview can return a failure to the Code Workspace for correction, or return a result to Request Context.
In this scenario a reviewed, authorised version proceeds from Tests and Preview to Sites Deployment. Publication is a separate step, not an automatic consequence of a successful test.
Sites Deployment reports its result through the Response Stream.

## Abstract inference boundary
Model Inference can send response output through the Response Stream.
The Response Stream presents output in the User-visible Result.
A tool failure must be reported as a failure; a new attempt must not imply the first call succeeded.
The inference boundary deliberately omits internal infrastructure details not established by the public documentation.

## Public capability sources
https://developers.openai.com/codex/skills
https://developers.openai.com/codex/mcp
https://developers.openai.com/api/docs/guides/tools-computer-use
https://developers.openai.com/api/docs/guides/streaming-responses
https://learn.chatgpt.com/docs/sites
