# File processing architecture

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

The Processing Cluster contains API Gateway, Job Queue and Worker, and a nested Data Services boundary. Data Services contains PostgreSQL and Object Storage. Browser and Notification Service are outside the cluster.