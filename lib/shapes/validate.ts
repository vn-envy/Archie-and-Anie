import {ShapeError,type IconArt,type ShapeIssue,type ShapeSpec} from './types.ts';
/** Gates G0–G5 and G7 (WS-C). Build and test time only: no request path calls it. [] means the spec passes. */
export function validateShape(spec:ShapeSpec,art?:IconArt):ShapeIssue[]{void spec;void art;throw new ShapeError('P2-C: not implemented');}
