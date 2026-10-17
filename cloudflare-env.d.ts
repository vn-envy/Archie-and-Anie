declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    /** Static assets (dist/client); the Worker reads per-id art from /art/<ART_VERSION>/ (lib/art/worker.ts). */
    ASSETS?: Fetcher;
  }
}
