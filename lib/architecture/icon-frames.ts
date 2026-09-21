// Optical bounds normalized to a 100-unit maximum span. Existing frames preserved.
import {isometryNewIds} from './isometry-catalog';
import type {IconId} from './icon-catalog';
export const iconFrames:Record<IconId,{scale:number;x:number;y:number}>={...Object.fromEntries(isometryNewIds.map(id=>[id,{scale:1,x:0,y:0}])) as Record<typeof isometryNewIds[number],{scale:number;x:number;y:number}>,
  "filter": {
    "scale": 1.16279,
    "x": 3.48837,
    "y": 0
  },
  "compare": {
    "scale": 1.02564,
    "x": 0,
    "y": 2.05128
  },
  "preview": {
    "scale": 1.15607,
    "x": -1.7341,
    "y": 4.04624
  },
  "upload": {
    "scale": 1.06952,
    "x": 0,
    "y": 0
  },
  "editor": {
    "scale": 1.12676,
    "x": -0.70423,
    "y": 2.25352
  },
  "checkout": {
    "scale": 1.15607,
    "x": 3.46821,
    "y": -0.57803
  },
  "empty": {
    "scale": 1.0929,
    "x": 3.27869,
    "y": -1.63934
  },
  "attach": {
    "scale": 1.14943,
    "x": -2.01149,
    "y": 0.57471
  },
  "voice": {
    "scale": 1.16279,
    "x": 3.48837,
    "y": -4.94186
  },
  "multimodal": {
    "scale": 1.0582,
    "x": 0.5291,
    "y": 6.87831
  },
  "stream": {
    "scale": 1.15274,
    "x": 5.04323,
    "y": -3.45821
  },
  "citation": {
    "scale": 1.15607,
    "x": -2.89017,
    "y": -0.57803
  },
  "handoff": {
    "scale": 1.06952,
    "x": 3.20856,
    "y": -4.94652
  },
  "diff": {
    "scale": 1.04712,
    "x": 0,
    "y": 0
  },
  "cancel": {
    "scale": 1.0929,
    "x": 2.18579,
    "y": -0.13661
  },
  "undo": {
    "scale": 1.12994,
    "x": -3.38983,
    "y": -1.9774
  },
  "client": {
    "scale": 0.9434,
    "x": 0,
    "y": -2.3585
  },
  "service": {
    "scale": 0.96618,
    "x": 2.8986,
    "y": -2.657
  },
  "database": {
    "scale": 1.0989,
    "x": 3.2967,
    "y": 1.6484
  },
  "queue": {
    "scale": 1,
    "x": 0,
    "y": -0.5
  },
  "storage": {
    "scale": 1.06383,
    "x": 3.1915,
    "y": -2.6596
  },
  "external": {
    "scale": 0.85837,
    "x": -2.7897,
    "y": 3.6481
  },
  "pipeline": {
    "scale": 1.02041,
    "x": 3.0612,
    "y": 0.5102
  },
  "security": {
    "scale": 0.98039,
    "x": 0,
    "y": 0
  },
  "gateway": {
    "scale": 1.06383,
    "x": 0,
    "y": 5.3191
  },
  "load_balancer": {
    "scale": 0.98039,
    "x": -0.9804,
    "y": 0
  },
  "cache": {
    "scale": 1.11111,
    "x": 0,
    "y": 2.2222
  },
  "worker": {
    "scale": 1.08696,
    "x": 0,
    "y": 4.3478
  },
  "scheduler": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "container": {
    "scale": 1.06383,
    "x": 3.1915,
    "y": 0.5319
  },
  "cluster": {
    "scale": 0.98039,
    "x": 2.9412,
    "y": -0.4902
  },
  "function": {
    "scale": 1,
    "x": 0,
    "y": 0
  },
  "cli": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "library": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "compiler": {
    "scale": 1.02041,
    "x": 0,
    "y": 2.0408
  },
  "plugin": {
    "scale": 1.03093,
    "x": -8.7629,
    "y": 4.6392
  },
  "runtime": {
    "scale": 1.08696,
    "x": 3.2609,
    "y": 2.1739
  },
  "bridge": {
    "scale": 0.9901,
    "x": 1.4851,
    "y": 0.7426
  },
  "collector": {
    "scale": 1.08696,
    "x": 2.1739,
    "y": -1.087
  },
  "scraper": {
    "scale": 1.03093,
    "x": 0.5155,
    "y": -1.5464
  },
  "timeseries": {
    "scale": 1.0989,
    "x": 3.2967,
    "y": 1.6484
  },
  "query": {
    "scale": 1.02041,
    "x": -3.0612,
    "y": 2.0408
  },
  "alert": {
    "scale": 1.08108,
    "x": 2.7027,
    "y": 4.0541
  },
  "dashboard": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "registry": {
    "scale": 1.13636,
    "x": 0,
    "y": -5.1136
  },
  "discovery": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "click": {
    "scale": 0.95238,
    "x": 9.0476,
    "y": 5.2381
  },
  "keyboard": {
    "scale": 0.96154,
    "x": 0,
    "y": 0
  },
  "gesture": {
    "scale": 1.02041,
    "x": 3.0612,
    "y": 0
  },
  "form": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "navigation": {
    "scale": 1.02041,
    "x": 0,
    "y": -3.0612
  },
  "tooltip": {
    "scale": 0.9434,
    "x": 0,
    "y": 10.3774
  },
  "state": {
    "scale": 0.9434,
    "x": 0,
    "y": 0
  },
  "session": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "search": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "media": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "refresh": {
    "scale": 1.08696,
    "x": 0,
    "y": 0
  },
  "component": {
    "scale": 0.9434,
    "x": 0,
    "y": 5.1887
  },
  "start": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "step": {
    "scale": 1.08696,
    "x": 0,
    "y": 0
  },
  "decision": {
    "scale": 1,
    "x": 0,
    "y": 0
  },
  "parallel": {
    "scale": 1.04167,
    "x": 0,
    "y": 9.8958
  },
  "merge": {
    "scale": 1.04167,
    "x": 0,
    "y": 5.7292
  },
  "approval": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "wait": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "retry": {
    "scale": 1.40845,
    "x": 4.9296,
    "y": -2.8169
  },
  "batch": {
    "scale": 1.02041,
    "x": 0,
    "y": -13.5204
  },
  "transform": {
    "scale": 1.03093,
    "x": 0.5155,
    "y": -1.2887
  },
  "encryption": {
    "scale": 0.98039,
    "x": 2.9412,
    "y": -1.4706
  },
  "complete": {
    "scale": 1.06383,
    "x": 0,
    "y": 0
  },
  "model": {
    "scale": 1.02041,
    "x": 0,
    "y": 0
  },
  "retrieval": {
    "scale": 1.1236,
    "x": 0.5618,
    "y": -3.6517
  },
  "plan": {
    "scale": 1.08696,
    "x": 0,
    "y": 0
  },
  "decompose": {
    "scale": 1.04167,
    "x": 0,
    "y": -2.0833
  },
  "tool": {
    "scale": 1.16279,
    "x": -5.814,
    "y": -8.7209
  },
  "memory": {
    "scale": 1.11111,
    "x": 0,
    "y": 0
  },
  "observe": {
    "scale": 0.96154,
    "x": 0,
    "y": 0
  },
  "safety": {
    "scale": 0.98039,
    "x": 0,
    "y": 0
  },
  "context": {
    "scale": 1.08696,
    "x": 0,
    "y": 0
  },
  "evaluate": {
    "scale": 1.1236,
    "x": 3.3708,
    "y": -2.809
  },
  "clarify": {
    "scale": 1.06383,
    "x": 0,
    "y": -3.7234
  },
  "learn": {
    "scale": 1.10497,
    "x": 2.2099,
    "y": -14.0884
  },
  "sink": {
    "scale": 1.08696,
    "x": 0,
    "y": 7.8804
  },
  "fanout": {
    "scale": 1.07527,
    "x": 0.5376,
    "y": 0
  },
  "probe": {
    "scale": 1.1236,
    "x": -3.3708,
    "y": 0.5618
  },
  "schema": {
    "scale": 1.19048,
    "x": 0,
    "y": 0
  },
  "builder": {
    "scale": 1.04167,
    "x": 3.125,
    "y": -4.4271
  },
  "ingest": {
    "scale": 1.06383,
    "x": 3.1915,
    "y": 0
  },
  "compositor": {
    "scale": 1,
    "x": 0,
    "y": 0
  },
  "mobile": {
    "scale": 1.0929,
    "x": 2.18579,
    "y": 0
  },
  "camera_input": {
    "scale": 1.14286,
    "x": 0,
    "y": 1.71429
  },
  "remote_control": {
    "scale": 1.0929,
    "x": 0,
    "y": 0
  },
  "wearable": {
    "scale": 1.04712,
    "x": 0,
    "y": 0
  },
  "audio_output": {
    "scale": 1.26984,
    "x": 0.47619,
    "y": 4.44444
  }
};
