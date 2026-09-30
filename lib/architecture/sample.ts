import type {Architecture} from './model';
export const sampleDocument=`# File processing architecture

The Browser uploads a document to the API Gateway over HTTPS. The API Gateway authenticates the request and stores the original in Object Storage. It then publishes a processing job to the Job Queue.

The Worker consumes jobs from the Job Queue, reads the original from Object Storage, and stores extracted metadata in PostgreSQL. The Worker sends a completion event to the Notification Service, which notifies the Browser.

Components:
- Browser: customer-facing web client.
- API Gateway: authentication and upload endpoint.
- Object Storage: original files and processed assets.
- Job Queue: durable asynchronous processing jobs.
- Worker: document extraction and transformation.
- PostgreSQL: document metadata and job status.
- Notification Service: realtime completion updates.
`;
/** What the studio opens on: nothing, so a visitor never mistakes an example for their own diagram. */
export const emptyArchitecture:Architecture={title:'Untitled diagram',summary:'',nodes:[],edges:[],flows:[],boundaries:[],notes:[]};
export const sample:Architecture={title:'Document processing',summary:'From upload to insight. A resilient, asynchronous document pipeline.',nodes:[
{id:'browser',label:'Browser',kind:'client',description:'Customer-facing web client',evidence:'Browser'},
{id:'api',label:'API Gateway',kind:'service',icon:'gateway',description:'Authentication and upload endpoint',evidence:'API Gateway'},
{id:'storage',label:'Object Storage',kind:'storage',description:'Original files and processed assets',evidence:'Object Storage'},
{id:'queue',label:'Job Queue',kind:'queue',description:'Durable asynchronous jobs',evidence:'Job Queue'},
{id:'worker',label:'Worker',kind:'service',icon:'worker',description:'Document extraction and transformation',evidence:'Worker'},
{id:'db',label:'PostgreSQL',kind:'database',description:'Document metadata and job status',evidence:'PostgreSQL'},
{id:'notify',label:'Notifications',kind:'external',description:'Realtime completion updates',evidence:'Notification Service'}],edges:[
{id:'upload',source:'browser',target:'api',label:'Upload document',kind:'request',evidence:'The Browser uploads a document to the API Gateway over HTTPS.',inferred:false},
{id:'save',source:'api',target:'storage',label:'Store original',kind:'storage',evidence:'The API Gateway authenticates the request and stores the original in Object Storage.',inferred:false},
{id:'enqueue',source:'api',target:'queue',label:'Publish job',kind:'event',evidence:'It then publishes a processing job to the Job Queue.',inferred:false},
{id:'consume',source:'queue',target:'worker',label:'Process job',kind:'event',evidence:'The Worker consumes jobs from the Job Queue',inferred:false},
{id:'read',source:'worker',target:'storage',label:'Read original',kind:'storage',evidence:'reads the original from Object Storage',inferred:false},
{id:'write',source:'worker',target:'db',label:'Save metadata',kind:'storage',evidence:'stores extracted metadata in PostgreSQL',inferred:false},
{id:'complete',source:'worker',target:'notify',label:'Completion event',kind:'event',evidence:'The Worker sends a completion event to the Notification Service',inferred:false},{id:'notify_browser',source:'notify',target:'browser',label:'Notify customer',kind:'event',evidence:'which notifies the Browser',inferred:false}],boundaries:[],flows:[{id:'processing',label:'Document lifecycle',description:'Follow a document from upload through processing to completion.',edgeIds:['upload','enqueue','consume','complete','notify_browser']}],notes:[]};
