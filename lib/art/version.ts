/** The version of the per-id art in static assets: the first 12 hex digits of sha256 of
 *  lib/architecture/isometry-data.json. Written by scripts/build-art.mjs, which serves the art at /art/<ART_VERSION>/<id>.json;
 *  scripts/check-art.ts fails when it is stale. */
export const ART_VERSION = '0c7691954308';
