// Reviewed scene data from the supplied V3 design. These are illustrative examples, not model output.
export type Family = 'blue' | 'violet' | 'teal' | 'amber';
export type SceneNode = {id:string;icon:string;c:number;r:number;label:string};
export type Scene = {id:string;title:string;nodes:SceneNode[];edges:[string,string][];edgeKind?:'request'|'event'|'dependency'|'storage'|'transfer'};
export type Persona = {id:string;role:string;world:string;icon:string;scene:string;kind:string;from:string;use:string;hook:string;story:string};
export type IconEntry = {id:string;label:string;group:string;family:Family};
export const SCENES:Scene[] = [
  {
    "id": "arch",
    "title": "Service architecture",
    "nodes": [
      {
        "id": "cl",
        "icon": "client",
        "c": 0,
        "r": 2,
        "label": "Web client"
      },
      {
        "id": "gw",
        "icon": "gateway",
        "c": 1,
        "r": 2,
        "label": "API gateway"
      },
      {
        "id": "lb",
        "icon": "load_balancer",
        "c": 2,
        "r": 2,
        "label": "Balancer"
      },
      {
        "id": "s1",
        "icon": "service",
        "c": 3,
        "r": 1,
        "label": "Orders svc"
      },
      {
        "id": "s2",
        "icon": "service",
        "c": 3,
        "r": 3,
        "label": "Catalog svc"
      },
      {
        "id": "db",
        "icon": "database",
        "c": 4,
        "r": 2,
        "label": "Postgres"
      },
      {
        "id": "ca",
        "icon": "cache",
        "c": 4,
        "r": 0,
        "label": "Redis"
      },
      {
        "id": "q",
        "icon": "queue",
        "c": 4,
        "r": 4,
        "label": "Events"
      },
      {
        "id": "wk",
        "icon": "worker",
        "c": 5,
        "r": 4,
        "label": "Worker"
      }
    ],
    "edges": [
      [
        "cl",
        "gw"
      ],
      [
        "gw",
        "lb"
      ],
      [
        "lb",
        "s1"
      ],
      [
        "lb",
        "s2"
      ],
      [
        "s1",
        "db"
      ],
      [
        "s2",
        "db"
      ],
      [
        "s1",
        "ca"
      ],
      [
        "s2",
        "q"
      ],
      [
        "q",
        "wk"
      ]
    ]
  },
  {
    "id": "o2c",
    "title": "Order to cash",
    "nodes": [
      {
        "id": "cu",
        "icon": "customer",
        "c": 0,
        "r": 1,
        "label": "customer"
      },
      {
        "id": "sf",
        "icon": "storefront",
        "c": 1,
        "r": 1,
        "label": "storefront"
      },
      {
        "id": "ck",
        "icon": "checkout",
        "c": 2,
        "r": 1,
        "label": "checkout"
      },
      {
        "id": "inv",
        "icon": "invoice",
        "c": 3,
        "r": 1,
        "label": "invoice"
      },
      {
        "id": "cf",
        "icon": "cashflow",
        "c": 4,
        "r": 1,
        "label": "Cash flow"
      },
      {
        "id": "rev",
        "icon": "revenue",
        "c": 5,
        "r": 0,
        "label": "revenue"
      },
      {
        "id": "tax",
        "icon": "tax",
        "c": 5,
        "r": 2,
        "label": "tax"
      },
      {
        "id": "pr",
        "icon": "profit",
        "c": 6,
        "r": 0,
        "label": "profit"
      }
    ],
    "edges": [
      [
        "cu",
        "sf"
      ],
      [
        "sf",
        "ck"
      ],
      [
        "ck",
        "inv"
      ],
      [
        "inv",
        "cf"
      ],
      [
        "cf",
        "rev"
      ],
      [
        "cf",
        "tax"
      ],
      [
        "rev",
        "pr"
      ]
    ]
  },
  {
    "id": "lastmile",
    "title": "Last-mile network",
    "nodes": [
      {
        "id": "sp",
        "icon": "supplier",
        "c": 0,
        "r": 1,
        "label": "supplier"
      },
      {
        "id": "fm",
        "icon": "first_mile",
        "c": 1,
        "r": 1,
        "label": "First mile"
      },
      {
        "id": "wh",
        "icon": "warehouse",
        "c": 2,
        "r": 1,
        "label": "warehouse"
      },
      {
        "id": "cd",
        "icon": "cross_dock",
        "c": 3,
        "r": 1,
        "label": "Cross-dock"
      },
      {
        "id": "lh",
        "icon": "line_haul",
        "c": 4,
        "r": 1,
        "label": "Line haul"
      },
      {
        "id": "lm",
        "icon": "last_mile",
        "c": 5,
        "r": 1,
        "label": "Last mile"
      },
      {
        "id": "cu",
        "icon": "customer",
        "c": 6,
        "r": 1,
        "label": "customer"
      },
      {
        "id": "rt",
        "icon": "returns",
        "c": 4,
        "r": 3,
        "label": "returns"
      }
    ],
    "edges": [
      [
        "sp",
        "fm"
      ],
      [
        "fm",
        "wh"
      ],
      [
        "wh",
        "cd"
      ],
      [
        "cd",
        "lh"
      ],
      [
        "lh",
        "lm"
      ],
      [
        "lm",
        "cu"
      ],
      [
        "cu",
        "rt"
      ],
      [
        "rt",
        "wh"
      ]
    ]
  },
  {
    "id": "funnel",
    "title": "Marketing funnel",
    "nodes": [
      {
        "id": "ad",
        "icon": "ad_spend",
        "c": 0,
        "r": 1,
        "label": "Ad spend"
      },
      {
        "id": "cp",
        "icon": "campaign",
        "c": 1,
        "r": 1,
        "label": "campaign"
      },
      {
        "id": "re",
        "icon": "reach",
        "c": 2,
        "r": 1,
        "label": "reach"
      },
      {
        "id": "ld",
        "icon": "lead",
        "c": 3,
        "r": 1,
        "label": "lead"
      },
      {
        "id": "fn",
        "icon": "funnel",
        "c": 4,
        "r": 1,
        "label": "funnel"
      },
      {
        "id": "cv",
        "icon": "conversion",
        "c": 5,
        "r": 1,
        "label": "conversion"
      },
      {
        "id": "cu",
        "icon": "customer",
        "c": 6,
        "r": 1,
        "label": "customer"
      },
      {
        "id": "rf",
        "icon": "referral",
        "c": 3,
        "r": 3,
        "label": "referral"
      }
    ],
    "edges": [
      [
        "ad",
        "cp"
      ],
      [
        "cp",
        "re"
      ],
      [
        "re",
        "ld"
      ],
      [
        "ld",
        "fn"
      ],
      [
        "fn",
        "cv"
      ],
      [
        "cv",
        "cu"
      ],
      [
        "cu",
        "rf"
      ],
      [
        "rf",
        "re"
      ]
    ]
  },
  {
    "id": "train",
    "title": "Model-training loop",
    "nodes": [
      {
        "id": "ds",
        "icon": "dataset",
        "c": 0,
        "r": 1,
        "label": "dataset"
      },
      {
        "id": "tk",
        "icon": "tokenizer",
        "c": 1,
        "r": 1,
        "label": "tokenizer"
      },
      {
        "id": "tf",
        "icon": "transformer",
        "c": 2,
        "r": 1,
        "label": "transformer"
      },
      {
        "id": "gr",
        "icon": "gradient",
        "c": 3,
        "r": 1,
        "label": "gradient"
      },
      {
        "id": "cp",
        "icon": "checkpoint",
        "c": 4,
        "r": 1,
        "label": "checkpoint"
      },
      {
        "id": "ev",
        "icon": "evaluate",
        "c": 5,
        "r": 1,
        "label": "evaluate"
      },
      {
        "id": "ft",
        "icon": "fine_tune",
        "c": 3,
        "r": 3,
        "label": "Fine-tune"
      },
      {
        "id": "rl",
        "icon": "rlhf",
        "c": 5,
        "r": 3,
        "label": "RLHF"
      }
    ],
    "edges": [
      [
        "ds",
        "tk"
      ],
      [
        "tk",
        "tf"
      ],
      [
        "tf",
        "gr"
      ],
      [
        "gr",
        "cp"
      ],
      [
        "cp",
        "ev"
      ],
      [
        "ev",
        "rl"
      ],
      [
        "rl",
        "ft"
      ],
      [
        "ft",
        "tf"
      ]
    ]
  },
  {
    "id": "agents",
    "title": "Agent loop",
    "nodes": [
      {
        "id": "g",
        "icon": "goal",
        "c": 0,
        "r": 1,
        "label": "goal"
      },
      {
        "id": "p",
        "icon": "plan",
        "c": 1,
        "r": 1,
        "label": "plan"
      },
      {
        "id": "o",
        "icon": "orchestrator",
        "c": 2,
        "r": 1,
        "label": "orchestrator"
      },
      {
        "id": "b",
        "icon": "browser_use",
        "c": 3,
        "r": 0,
        "label": "Browser"
      },
      {
        "id": "f",
        "icon": "file_access",
        "c": 3,
        "r": 2,
        "label": "Files"
      },
      {
        "id": "ob",
        "icon": "observe",
        "c": 4,
        "r": 1,
        "label": "observe"
      },
      {
        "id": "r",
        "icon": "reflect",
        "c": 5,
        "r": 1,
        "label": "reflect"
      },
      {
        "id": "m",
        "icon": "memory",
        "c": 5,
        "r": 3,
        "label": "memory"
      }
    ],
    "edges": [
      [
        "g",
        "p"
      ],
      [
        "p",
        "o"
      ],
      [
        "o",
        "b"
      ],
      [
        "o",
        "f"
      ],
      [
        "b",
        "ob"
      ],
      [
        "f",
        "ob"
      ],
      [
        "ob",
        "r"
      ],
      [
        "r",
        "m"
      ],
      [
        "m",
        "p"
      ]
    ]
  },
  {
    "id": "fab",
    "title": "Moulding line",
    "nodes": [
      {
        "id": "s",
        "icon": "silo",
        "c": 0,
        "r": 1,
        "label": "silo"
      },
      {
        "id": "h",
        "icon": "hopper",
        "c": 1,
        "r": 1,
        "label": "hopper"
      },
      {
        "id": "im",
        "icon": "injection_mold",
        "c": 2,
        "r": 1,
        "label": "Mould"
      },
      {
        "id": "ra",
        "icon": "robot_arm",
        "c": 3,
        "r": 1,
        "label": "Robot arm"
      },
      {
        "id": "cv",
        "icon": "conveyor",
        "c": 4,
        "r": 1,
        "label": "conveyor"
      },
      {
        "id": "mt",
        "icon": "metrology",
        "c": 5,
        "r": 1,
        "label": "metrology"
      },
      {
        "id": "pk",
        "icon": "packaging",
        "c": 6,
        "r": 1,
        "label": "packaging"
      },
      {
        "id": "sc",
        "icon": "scrap",
        "c": 5,
        "r": 3,
        "label": "scrap"
      }
    ],
    "edges": [
      [
        "s",
        "h"
      ],
      [
        "h",
        "im"
      ],
      [
        "im",
        "ra"
      ],
      [
        "ra",
        "cv"
      ],
      [
        "cv",
        "mt"
      ],
      [
        "mt",
        "pk"
      ],
      [
        "mt",
        "sc"
      ],
      [
        "sc",
        "h"
      ]
    ]
  },
  {
    "id": "research",
    "title": "Research cycle",
    "nodes": [
      {
        "id": "hy",
        "icon": "hypothesis",
        "c": 0,
        "r": 1,
        "label": "hypothesis"
      },
      {
        "id": "ex",
        "icon": "experiment",
        "c": 1,
        "r": 1,
        "label": "experiment"
      },
      {
        "id": "ob",
        "icon": "observation",
        "c": 2,
        "r": 1,
        "label": "observation"
      },
      {
        "id": "fi",
        "icon": "finding",
        "c": 3,
        "r": 1,
        "label": "finding"
      },
      {
        "id": "pa",
        "icon": "paper",
        "c": 4,
        "r": 1,
        "label": "paper"
      },
      {
        "id": "pr",
        "icon": "peer_review",
        "c": 5,
        "r": 1,
        "label": "Peer review"
      },
      {
        "id": "tk",
        "icon": "talk",
        "c": 6,
        "r": 1,
        "label": "talk"
      },
      {
        "id": "rp",
        "icon": "replication",
        "c": 5,
        "r": 3,
        "label": "replication"
      }
    ],
    "edges": [
      [
        "hy",
        "ex"
      ],
      [
        "ex",
        "ob"
      ],
      [
        "ob",
        "fi"
      ],
      [
        "fi",
        "pa"
      ],
      [
        "pa",
        "pr"
      ],
      [
        "pr",
        "tk"
      ],
      [
        "pr",
        "rp"
      ],
      [
        "rp",
        "ex"
      ]
    ]
  },
  {
    "id": "water",
    "title": "Watershed",
    "nodes": [
      {
        "id": "su",
        "icon": "sun",
        "c": 0,
        "r": 1,
        "label": "sun"
      },
      {
        "id": "cl",
        "icon": "cloud",
        "c": 1,
        "r": 1,
        "label": "cloud"
      },
      {
        "id": "ra",
        "icon": "rain",
        "c": 2,
        "r": 1,
        "label": "rain"
      },
      {
        "id": "mo",
        "icon": "mountain",
        "c": 3,
        "r": 1,
        "label": "mountain"
      },
      {
        "id": "ri",
        "icon": "river",
        "c": 4,
        "r": 1,
        "label": "river"
      },
      {
        "id": "da",
        "icon": "dam",
        "c": 5,
        "r": 1,
        "label": "dam"
      },
      {
        "id": "hp",
        "icon": "hydro_power",
        "c": 6,
        "r": 1,
        "label": "Hydro"
      },
      {
        "id": "we",
        "icon": "wetland",
        "c": 4,
        "r": 3,
        "label": "wetland"
      }
    ],
    "edges": [
      [
        "su",
        "cl"
      ],
      [
        "cl",
        "ra"
      ],
      [
        "ra",
        "mo"
      ],
      [
        "mo",
        "ri"
      ],
      [
        "ri",
        "da"
      ],
      [
        "da",
        "hp"
      ],
      [
        "ri",
        "we"
      ],
      [
        "we",
        "cl"
      ]
    ]
  },
  {
    "id": "refund",
    "title": "Refund flow",
    "nodes": [
      {
        "id": "cu",
        "icon": "customer",
        "c": 0,
        "r": 1,
        "label": "Customer"
      },
      {
        "id": "fm",
        "icon": "form",
        "c": 1,
        "r": 1,
        "label": "Refund request"
      },
      {
        "id": "md",
        "icon": "model",
        "c": 2,
        "r": 1,
        "label": "Assistant"
      },
      {
        "id": "po",
        "icon": "retrieval",
        "c": 3,
        "r": 0,
        "label": "Refund policy"
      },
      {
        "id": "ol",
        "icon": "query",
        "c": 3,
        "r": 2,
        "label": "Order lookup"
      },
      {
        "id": "ap",
        "icon": "approval",
        "c": 4,
        "r": 1,
        "label": "Approval"
      },
      {
        "id": "tr",
        "icon": "transfer",
        "c": 5,
        "r": 1,
        "label": "Refund"
      },
      {
        "id": "rp",
        "icon": "mobile",
        "c": 6,
        "r": 1,
        "label": "Reply"
      }
    ],
    "edges": [
      [
        "cu",
        "fm"
      ],
      [
        "fm",
        "md"
      ],
      [
        "md",
        "po"
      ],
      [
        "md",
        "ol"
      ],
      [
        "po",
        "ap"
      ],
      [
        "ol",
        "ap"
      ],
      [
        "ap",
        "tr"
      ],
      [
        "tr",
        "rp"
      ]
    ]
  },
  {
    "id": "ux",
    "title": "Checkout journey",
    "nodes": [
      {
        "id": "se",
        "icon": "search",
        "c": 0,
        "r": 1,
        "label": "Search"
      },
      {
        "id": "fi",
        "icon": "filter",
        "c": 1,
        "r": 1,
        "label": "Filters"
      },
      {
        "id": "pv",
        "icon": "preview",
        "c": 2,
        "r": 1,
        "label": "Product page"
      },
      {
        "id": "cm",
        "icon": "compare",
        "c": 2,
        "r": 3,
        "label": "Compare"
      },
      {
        "id": "ck",
        "icon": "checkout",
        "c": 3,
        "r": 1,
        "label": "Checkout"
      },
      {
        "id": "mb",
        "icon": "mobile",
        "c": 4,
        "r": 1,
        "label": "Order update"
      },
      {
        "id": "rt",
        "icon": "rating",
        "c": 5,
        "r": 1,
        "label": "Review"
      }
    ],
    "edges": [
      [
        "se",
        "fi"
      ],
      [
        "fi",
        "pv"
      ],
      [
        "pv",
        "cm"
      ],
      [
        "cm",
        "ck"
      ],
      [
        "pv",
        "ck"
      ],
      [
        "ck",
        "mb"
      ],
      [
        "mb",
        "rt"
      ]
    ]
  },
  {
    "id": "rag",
    "title": "Support assistant",
    "nodes": [
      {
        "id": "q",
        "icon": "voice",
        "c": 0,
        "r": 1,
        "label": "Question"
      },
      {
        "id": "em",
        "icon": "embedding",
        "c": 1,
        "r": 1,
        "label": "Embed"
      },
      {
        "id": "vs",
        "icon": "vector_store",
        "c": 1,
        "r": 3,
        "label": "Vector store"
      },
      {
        "id": "rt",
        "icon": "retrieval",
        "c": 2,
        "r": 3,
        "label": "Top matches"
      },
      {
        "id": "cx",
        "icon": "context",
        "c": 2,
        "r": 1,
        "label": "Context"
      },
      {
        "id": "md",
        "icon": "model",
        "c": 3,
        "r": 1,
        "label": "Model"
      },
      {
        "id": "sf",
        "icon": "safety",
        "c": 4,
        "r": 1,
        "label": "Guardrail"
      },
      {
        "id": "an",
        "icon": "stream",
        "c": 5,
        "r": 1,
        "label": "Answer"
      }
    ],
    "edges": [
      [
        "q",
        "em"
      ],
      [
        "em",
        "vs"
      ],
      [
        "vs",
        "rt"
      ],
      [
        "rt",
        "cx"
      ],
      [
        "cx",
        "md"
      ],
      [
        "md",
        "sf"
      ],
      [
        "sf",
        "an"
      ]
    ]
  },
  {
    "id": "chip",
    "title": "Chip line",
    "nodes": [
      {
        "id": "wf",
        "icon": "wafer",
        "c": 0,
        "r": 1,
        "label": "Wafer"
      },
      {
        "id": "li",
        "icon": "lithography",
        "c": 1,
        "r": 1,
        "label": "Litho"
      },
      {
        "id": "et",
        "icon": "etching",
        "c": 2,
        "r": 1,
        "label": "Etch"
      },
      {
        "id": "dp",
        "icon": "deposition",
        "c": 3,
        "r": 1,
        "label": "Deposition"
      },
      {
        "id": "wt",
        "icon": "wafer_test",
        "c": 4,
        "r": 1,
        "label": "Probe test"
      },
      {
        "id": "dc",
        "icon": "dicing",
        "c": 5,
        "r": 1,
        "label": "Dicing"
      },
      {
        "id": "db",
        "icon": "die_bond",
        "c": 6,
        "r": 1,
        "label": "Packaging"
      },
      {
        "id": "sc",
        "icon": "scrap",
        "c": 4,
        "r": 3,
        "label": "Scrap"
      }
    ],
    "edges": [
      [
        "wf",
        "li"
      ],
      [
        "li",
        "et"
      ],
      [
        "et",
        "dp"
      ],
      [
        "dp",
        "wt"
      ],
      [
        "wt",
        "dc"
      ],
      [
        "dc",
        "db"
      ],
      [
        "wt",
        "sc"
      ]
    ]
  },
  {
    "id": "lesson",
    "title": "How a plant grows",
    "nodes": [
      {
        "id": "su",
        "icon": "sun",
        "c": 0,
        "r": 0,
        "label": "Light"
      },
      {
        "id": "ra",
        "icon": "rain",
        "c": 0,
        "r": 2,
        "label": "Water"
      },
      {
        "id": "ph",
        "icon": "photosynthesis",
        "c": 1,
        "r": 1,
        "label": "Photosynthesis"
      },
      {
        "id": "pg",
        "icon": "plant_growth",
        "c": 2,
        "r": 1,
        "label": "Growth"
      },
      {
        "id": "fl",
        "icon": "flower",
        "c": 3,
        "r": 1,
        "label": "Flower"
      },
      {
        "id": "po",
        "icon": "pollination",
        "c": 4,
        "r": 1,
        "label": "Pollination"
      },
      {
        "id": "se",
        "icon": "seeds",
        "c": 5,
        "r": 1,
        "label": "Seeds"
      },
      {
        "id": "tr",
        "icon": "tree",
        "c": 6,
        "r": 1,
        "label": "New plant"
      }
    ],
    "edges": [
      [
        "su",
        "ph"
      ],
      [
        "ra",
        "ph"
      ],
      [
        "ph",
        "pg"
      ],
      [
        "pg",
        "fl"
      ],
      [
        "fl",
        "po"
      ],
      [
        "po",
        "se"
      ],
      [
        "se",
        "tr"
      ]
    ]
  },
  {
    "id": "netzero",
    "title": "Net-zero path",
    "nodes": [
      {
        "id": "sp",
        "icon": "solar_panel",
        "c": 0,
        "r": 0,
        "label": "Solar"
      },
      {
        "id": "wt",
        "icon": "wind_turbine",
        "c": 0,
        "r": 2,
        "label": "Wind"
      },
      {
        "id": "pl",
        "icon": "supplier",
        "c": 1,
        "r": 1,
        "label": "Plant"
      },
      {
        "id": "lh",
        "icon": "line_haul",
        "c": 2,
        "r": 1,
        "label": "Freight"
      },
      {
        "id": "em",
        "icon": "emissions",
        "c": 3,
        "r": 1,
        "label": "Emissions"
      },
      {
        "id": "fo",
        "icon": "forest",
        "c": 4,
        "r": 1,
        "label": "Reforestation"
      },
      {
        "id": "cs",
        "icon": "carbon_sink",
        "c": 5,
        "r": 1,
        "label": "Carbon sink"
      },
      {
        "id": "kp",
        "icon": "kpi",
        "c": 6,
        "r": 1,
        "label": "Net zero"
      }
    ],
    "edges": [
      [
        "sp",
        "pl"
      ],
      [
        "wt",
        "pl"
      ],
      [
        "pl",
        "lh"
      ],
      [
        "lh",
        "em"
      ],
      [
        "em",
        "fo"
      ],
      [
        "fo",
        "cs"
      ],
      [
        "cs",
        "kp"
      ]
    ]
  }
];
export const PERSONAS:Persona[] = [
  {
    "role": "Vibe coder",
    "world": "Software",
    "icon": "cli",
    "scene": "arch",
    "kind": "REPO",
    "from": "github.com/you/weekend-saas",
    "use": "README · handoff doc",
    "hook": "You built it in a weekend. Map it before Monday.",
    "story": "Your AI pair wrote half of it. Paste the repo link and the contractor who starts Monday sees what talks to what — no scrolling back through 400 chat messages.",
    "id": "vibe-coder"
  },
  {
    "role": "Product designer",
    "world": "Software",
    "icon": "mobile",
    "scene": "ux",
    "kind": "IMG",
    "from": "checkout-whiteboard.jpg",
    "use": "Figma · design review",
    "hook": "Connect the screens. Show the journey.",
    "story": "Photograph the whiteboard after the workshop. The editable SVG goes into Figma; the moving version plays in the design review.",
    "id": "product-designer"
  },
  {
    "role": "AI engineer",
    "world": "AI & agents",
    "icon": "model",
    "scene": "rag",
    "kind": "MD",
    "from": "support-assistant.md",
    "use": "Design review · API docs",
    "hook": "Show what the agent actually does.",
    "story": "Nobody in the review reads prompts. Paste the design doc and they watch a question travel through the vector store and the guardrail before it becomes an answer.",
    "id": "ai-engineer"
  },
  {
    "role": "Founder",
    "world": "Business",
    "icon": "launch",
    "scene": "o2c",
    "kind": "IMG",
    "from": "napkin-model.jpg",
    "use": "Seed deck · one-pager",
    "hook": "Make the money slide make sense.",
    "story": "Snap the napkin. Investors follow one order from storefront to profit and see exactly where tax splits off — animated on slide four, still in the one-pager.",
    "id": "founder"
  },
  {
    "role": "Ops lead",
    "world": "Business",
    "icon": "warehouse",
    "scene": "lastmile",
    "kind": "MD",
    "from": "fulfilment-sop.md",
    "use": "Onboarding · warehouse TV",
    "hook": "The SOP nobody reads, as a loop everyone follows.",
    "story": "Twelve pages of procedure become one network — supplier to doorstep, with returns folding back into the warehouse. New starters get it on day one.",
    "id": "ops-lead"
  },
  {
    "role": "Plant engineer",
    "world": "Industry",
    "icon": "robot_arm",
    "scene": "chip",
    "kind": "MD",
    "from": "line-7-routing.md",
    "use": "Shift handover · audits",
    "hook": "One box per machine. The whole line on one screen.",
    "story": "Wafer to packaged die, with the scrap path in plain sight. The same diagram briefs the night shift and walks the customer’s auditor through the line.",
    "id": "plant-engineer"
  },
  {
    "role": "Computing teacher",
    "world": "Knowledge",
    "icon": "whiteboard",
    "scene": "train",
    "kind": "MD",
    "from": "how-models-learn.md",
    "use": "Class projector · worksheet",
    "hook": "A lesson that moves while you talk.",
    "story": "Paste Tuesday’s notes on how a model learns. Data goes in, the model trains, is tested and fine-tuned, and the class watches it happen instead of copying it down.",
    "id": "computing-teacher"
  },
  {
    "role": "Growth marketer",
    "world": "Business",
    "icon": "campaign",
    "scene": "funnel",
    "kind": "MD",
    "from": "launch-campaign.md",
    "use": "Campaign brief · team update",
    "hook": "Show where the customers come from.",
    "story": "Paste the campaign plan. The team follows the budget from the first ad to a lead, a sale and the referral that brings in the next customer.",
    "id": "growth-marketer"
  },
  {
    "role": "Support lead",
    "world": "Business",
    "icon": "approval",
    "scene": "refund",
    "kind": "MD",
    "from": "refund-playbook.md",
    "use": "Agent training · help centre",
    "hook": "Every refund, handled the same way.",
    "story": "Paste the refund playbook. New agents watch a request pass the policy check, the order lookup and the approval before the reply goes out.",
    "id": "support-lead"
  }
];
export const ICONS:IconEntry[] = [
  {
    "id": "ab_test",
    "label": "A/B test",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "accelerator",
    "label": "Accelerator / GPU",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "ad_spend",
    "label": "Ad spend",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "air_freight",
    "label": "Air freight / launch cargo",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "alert",
    "label": "Alerting",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "analogy",
    "label": "Analogy",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "andon",
    "label": "Andon / status light",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "angle",
    "label": "Angle / geometry",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "approval",
    "label": "Human approval",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "aquifer",
    "label": "Aquifer / groundwater",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "assembly",
    "label": "Assembly line",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "atom",
    "label": "Atom",
    "group": "physics",
    "family": "teal"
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
    "id": "beaker",
    "label": "Beaker / solution",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "before_after",
    "label": "Before / after",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "benchmark",
    "label": "Benchmark / leaderboard",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "bending",
    "label": "Bending / press brake",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "biodiversity",
    "label": "Biodiversity",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "bird",
    "label": "Bird",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "bottleneck",
    "label": "Bottleneck / constraint",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "brand",
    "label": "Brand",
    "group": "growth",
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
    "id": "budget",
    "label": "Budget allocation",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "builder",
    "label": "Builder",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "burner",
    "label": "Burner / heat",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "butterfly",
    "label": "Butterfly / insect",
    "group": "ecology",
    "family": "teal"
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
    "id": "campaign",
    "label": "Campaign",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "cancel",
    "label": "Stop / cancel",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "capacity",
    "label": "Capacity / utilisation",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "carbon_sink",
    "label": "Carbon sink",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "cashflow",
    "label": "Cash flow",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "casting",
    "label": "Casting / mould fill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "catalyst",
    "label": "Catalyst",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "cause_effect",
    "label": "Cause and effect",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "cell_division",
    "label": "Cell division",
    "group": "life_science",
    "family": "teal"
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
    "id": "churn",
    "label": "Churn",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "circuit",
    "label": "Circuit / current",
    "group": "physics",
    "family": "teal"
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
    "id": "cleanroom",
    "label": "Cleanroom",
    "group": "manufacturing",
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
    "id": "cloud",
    "label": "Cloud",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "cluster",
    "label": "Cluster",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "cnc_mill",
    "label": "CNC mill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "coal",
    "label": "Coal",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "coating",
    "label": "Coating / paint",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "collector",
    "label": "Metrics collector",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "collision",
    "label": "Collision / momentum",
    "group": "physics",
    "family": "teal"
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
    "id": "compliance",
    "label": "Compliance",
    "group": "org",
    "family": "blue"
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
    "id": "concept_card",
    "label": "Concept / definition",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "consolidation",
    "label": "Memory consolidation",
    "group": "cognition",
    "family": "teal"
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
    "id": "control_panel",
    "label": "Control panel (PLC / HMI)",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "conversion",
    "label": "Conversion",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "conveyor",
    "label": "Conveyor",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "coral_reef",
    "label": "Coral reef",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "crane",
    "label": "Overhead crane",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "crop_field",
    "label": "Crop field",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "cross_dock",
    "label": "Cross-dock / hub",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "crusher",
    "label": "Crusher / mill",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "crystal",
    "label": "Crystallisation",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "curing",
    "label": "UV curing",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "customer",
    "label": "Customer / user",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "dam",
    "label": "Dam / reservoir",
    "group": "resources",
    "family": "blue"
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
    "id": "day_night",
    "label": "Day and night",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "deal",
    "label": "Deal / contract",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "debt",
    "label": "Debt / liability",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "decay",
    "label": "Decay / decomposition",
    "group": "ecology",
    "family": "teal"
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
    "id": "deforestation",
    "label": "Deforestation",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "deposition",
    "label": "Deposition (CVD / PVD)",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "dice",
    "label": "Dice / probability",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "dicing",
    "label": "Wafer dicing",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "die_bond",
    "label": "Die attach / chip packaging",
    "group": "manufacturing",
    "family": "blue"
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
    "id": "discussion",
    "label": "Discussion / debate",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "distill",
    "label": "Distillation",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "distillation",
    "label": "Distillation / separation",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "dna",
    "label": "DNA / genetics",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "download",
    "label": "File download",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "dune",
    "label": "Dune / desert",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "earthquake",
    "label": "Earthquake",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "editor",
    "label": "Edit / compose",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "electrolysis",
    "label": "Electrolysis",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "embedding",
    "label": "Embedding",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "emissions",
    "label": "Emissions",
    "group": "resources",
    "family": "blue"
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
    "id": "energy",
    "label": "Energy / bounce",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "environment",
    "label": "Environment",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "episodic",
    "label": "Episodic memory",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "equation",
    "label": "Equation / algebra",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "equilibrium",
    "label": "Equilibrium / reversible",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "erosion",
    "label": "Erosion",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "escalation",
    "label": "Escalation",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "etching",
    "label": "Etching",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "evaluate",
    "label": "Evaluation",
    "group": "ai",
    "family": "amber"
  },
  {
    "id": "example",
    "label": "Example / instance",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "expense",
    "label": "Expense / cost",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "experiment",
    "label": "Experiment / control",
    "group": "research",
    "family": "teal"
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
    "id": "extinction",
    "label": "Extinction",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "extruder",
    "label": "Extruder",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "fanout",
    "label": "Fan-out",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "fastening",
    "label": "Fastening / screwdriving",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "feedback_loop",
    "label": "Feedback loop",
    "group": "learning",
    "family": "teal"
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
    "id": "finding",
    "label": "Finding / result",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "fine_tune",
    "label": "Fine-tuning",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "first_mile",
    "label": "First mile / pickup",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "fish",
    "label": "Fish",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "fishery",
    "label": "Fishery",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "flashcard",
    "label": "Flashcard / recall",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "flask",
    "label": "Flask / colour change",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "flood",
    "label": "Flood",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "flower",
    "label": "Flower / bloom",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "food_chain",
    "label": "Food chain / ecosystem",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "forecast",
    "label": "Forecast",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "forest",
    "label": "Forest",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "forgetting",
    "label": "Forgetting / decay",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "forklift",
    "label": "Forklift",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "form",
    "label": "Form submission",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "fraction",
    "label": "Fraction / proportion",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "function",
    "label": "Function",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "fungus",
    "label": "Fungus",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "funnel",
    "label": "Marketing funnel",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "furnace",
    "label": "Furnace",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "gantt",
    "label": "Timeline / plan",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "gas_piston",
    "label": "Gas and piston / pressure",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "gas_supply",
    "label": "Process gas supply",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "gateway",
    "label": "API gateway",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "geothermal",
    "label": "Geothermal",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "gesture",
    "label": "Gesture",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "glacier",
    "label": "Glacier / ice melt",
    "group": "earth",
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
    "id": "graph_curve",
    "label": "Graph / function",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "greenhouse",
    "label": "Greenhouse",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "grinding",
    "label": "Grinding / polishing",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "handoff",
    "label": "Agent handoff",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "harvest",
    "label": "Harvest",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "heart",
    "label": "Heart / circulation",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "heat_treat",
    "label": "Heat treatment / oven",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "hiring",
    "label": "Hiring / onboarding",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "hopper",
    "label": "Hopper / raw material feed",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "hydro_power",
    "label": "Hydro power",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "hypothesis",
    "label": "Hypothesis",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "idea",
    "label": "Idea / insight",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "inclined_plane",
    "label": "Inclined plane",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "ingest",
    "label": "Ingest endpoint",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "injection_mold",
    "label": "Injection moulding",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "inventory",
    "label": "Inventory / stock",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "investment",
    "label": "Investment / capex",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "invoice",
    "label": "Invoice / billing",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "irrigation",
    "label": "Irrigation",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "kanban",
    "label": "Kanban board",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "keyboard",
    "label": "Keyboard shortcut",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "kpi",
    "label": "KPI / target",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "lab_notebook",
    "label": "Lab notebook",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "ladle",
    "label": "Ladle / pour",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "lake",
    "label": "Lake",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "landfill",
    "label": "Landfill / waste",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "laser_cut",
    "label": "Laser cutter",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "last_mile",
    "label": "Last mile / delivery",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "lathe",
    "label": "Lathe / turning",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "launch",
    "label": "Launch",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "lead",
    "label": "Lead generation",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "learn",
    "label": "Model training",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "lecture",
    "label": "Lecture / teacher",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "ledger",
    "label": "Ledger / accounting",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "lens",
    "label": "Lens / focus",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "lever",
    "label": "Lever / torque",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "library",
    "label": "Library / SDK",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "lightning",
    "label": "Storm / lightning",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "line_haul",
    "label": "Line haul / freight",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "literature_review",
    "label": "Literature review",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "lithography",
    "label": "Lithography",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "livestock",
    "label": "Livestock / pasture",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "load_balancer",
    "label": "Load balancer",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "loan",
    "label": "Loan / credit",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "logging",
    "label": "Logging / timber",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "long_context",
    "label": "Long context",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "magnet",
    "label": "Magnet / field",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "mastery_steps",
    "label": "Mastery / levels",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "media",
    "label": "Media loading",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "meeting",
    "label": "Meeting / sync",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "memory",
    "label": "Agent memory",
    "group": "ai",
    "family": "teal"
  },
  {
    "id": "mentor",
    "label": "Mentor / tutor",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "merge",
    "label": "Join / merge",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "metrology",
    "label": "Metrology (CMM)",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "microscope",
    "label": "Microscope",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "migration",
    "label": "Migration",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "mine",
    "label": "Mine",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "misconception",
    "label": "Misconception / correction",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "mixer",
    "label": "Mixer",
    "group": "manufacturing",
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
    "id": "molecule",
    "label": "Molecule",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "moon",
    "label": "Moon / phases",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "mountain",
    "label": "Mountain",
    "group": "earth",
    "family": "blue"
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
    "id": "nest",
    "label": "Nest / hatching",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "neuron",
    "label": "Neuron / signal",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "number_line",
    "label": "Number line / counting",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "observation",
    "label": "Observation / record",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "observe",
    "label": "Observation",
    "group": "ai",
    "family": "amber"
  },
  {
    "id": "offshore_rig",
    "label": "Offshore rig / gas",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "oil_well",
    "label": "Oil well",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "operator",
    "label": "Operator / workstation",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "orbit",
    "label": "Orbit / gravity",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "orchestrator",
    "label": "Orchestrator",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "ore",
    "label": "Ore / minerals",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "packaging",
    "label": "Packaging",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "paper",
    "label": "Paper / manuscript",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "parallel",
    "label": "Parallel split",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "payroll",
    "label": "Payroll / compensation",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "peer_review",
    "label": "Peer review",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "pendulum",
    "label": "Pendulum / oscillation",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "periodic_table",
    "label": "Periodic table / element",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "petri_dish",
    "label": "Petri dish / culture",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "ph_indicator",
    "label": "pH indicator",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "photosynthesis",
    "label": "Photosynthesis",
    "group": "ecology",
    "family": "teal"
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
    "id": "plant_growth",
    "label": "Plant growth",
    "group": "life_science",
    "family": "teal"
  },
  {
    "id": "plugin",
    "label": "Plugin / extension",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "pollination",
    "label": "Pollination",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "poster",
    "label": "Poster session",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "powder_bed",
    "label": "Powder bed (SLS / SLM)",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "practice_loop",
    "label": "Practice loop",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "press",
    "label": "Press / stamping",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "preview",
    "label": "Detail preview",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "pricing",
    "label": "Pricing",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "printer_3d",
    "label": "3D printer (FDM)",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "prism",
    "label": "Prism / dispersion",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "probe",
    "label": "Health probe",
    "group": "architecture",
    "family": "amber"
  },
  {
    "id": "procedural",
    "label": "Procedural memory / skill",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "profit",
    "label": "Profit / margin",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "projectile",
    "label": "Projectile motion",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "proof",
    "label": "Proof",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "protected_area",
    "label": "Protected area / conservation",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "pulley",
    "label": "Pulley",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "quality",
    "label": "Quality inspection",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "quarry",
    "label": "Quarry",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "quench",
    "label": "Quench / cooling",
    "group": "manufacturing",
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
    "id": "quiz",
    "label": "Quiz / assessment",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "rain",
    "label": "Rain",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "rating",
    "label": "Rating / feedback",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reach",
    "label": "Reach / audience",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "reaction",
    "label": "Reaction A + B → AB",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "reactor",
    "label": "Reactor / vessel",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "reasoning",
    "label": "Reasoning chain",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "referral",
    "label": "Referral",
    "group": "growth",
    "family": "violet"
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
    "id": "regulation",
    "label": "Regulation / legal",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "remote_control",
    "label": "Remote control",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "replication",
    "label": "Replication",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "reserve",
    "label": "Cash reserve / balance",
    "group": "finance",
    "family": "teal"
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
    "id": "returns",
    "label": "Returns / reverse logistics",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "revenue",
    "label": "Revenue / income",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "risk",
    "label": "Risk",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "river",
    "label": "River",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "rlhf",
    "label": "RLHF",
    "group": "training",
    "family": "violet"
  },
  {
    "id": "robot_arm",
    "label": "Robot arm",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "rolling_mill",
    "label": "Rolling mill",
    "group": "manufacturing",
    "family": "amber"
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
    "id": "sample",
    "label": "Sample / sampling",
    "group": "research",
    "family": "teal"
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
    "id": "score",
    "label": "Score / progress",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "scrap",
    "label": "Scrap / recycling",
    "group": "manufacturing",
    "family": "amber"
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
    "id": "search_tree",
    "label": "Search tree / planning",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "seasons",
    "label": "Seasons",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "security",
    "label": "Identity / policy",
    "group": "architecture",
    "family": "blue"
  },
  {
    "id": "seeds",
    "label": "Seeds / dispersal",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "segment",
    "label": "Segmentation",
    "group": "growth",
    "family": "violet"
  },
  {
    "id": "self_improve",
    "label": "Self-improvement",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "semantic",
    "label": "Semantic memory",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "sensor",
    "label": "Sensor / detection",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "sequence",
    "label": "Sequence / pattern",
    "group": "maths",
    "family": "teal"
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
    "id": "silo",
    "label": "Silo / bulk store",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "sink",
    "label": "Sink / egress",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "snow",
    "label": "Snow",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "solar_panel",
    "label": "Solar panel",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "sourcing",
    "label": "Sourcing / vendor selection",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "spawn",
    "label": "Spawn sub-agent",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "spool",
    "label": "Filament spool / feedstock",
    "group": "manufacturing",
    "family": "violet"
  },
  {
    "id": "spring_mass",
    "label": "Spring and mass",
    "group": "physics",
    "family": "teal"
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
    "id": "storefront",
    "label": "Store / point of sale",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "strata",
    "label": "Strata / geology",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "strategy",
    "label": "Strategy / direction",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "stream",
    "label": "Streaming response",
    "group": "ai",
    "family": "violet"
  },
  {
    "id": "subscription",
    "label": "Subscription / recurring",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "sun",
    "label": "Sun / sunlight",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "supplier",
    "label": "Supplier / factory",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "survey",
    "label": "Survey",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "swarm",
    "label": "Agent swarm",
    "group": "agentic",
    "family": "amber"
  },
  {
    "id": "symmetry",
    "label": "Symmetry / reflection",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "synthetic_data",
    "label": "Synthetic data",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "talk",
    "label": "Talk / presentation",
    "group": "research",
    "family": "teal"
  },
  {
    "id": "tax",
    "label": "Tax",
    "group": "finance",
    "family": "teal"
  },
  {
    "id": "team",
    "label": "Team",
    "group": "org",
    "family": "blue"
  },
  {
    "id": "test_tubes",
    "label": "Test tubes / samples",
    "group": "chemistry",
    "family": "teal"
  },
  {
    "id": "thermometer",
    "label": "Thermometer / temperature",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "tide",
    "label": "Tide / shore",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "timeseries",
    "label": "Time-series store",
    "group": "architecture",
    "family": "teal"
  },
  {
    "id": "titration",
    "label": "Titration",
    "group": "chemistry",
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
    "id": "tracking",
    "label": "Tracking / visibility",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "transfer",
    "label": "Transfer / settlement",
    "group": "finance",
    "family": "teal"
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
    "id": "tree",
    "label": "Tree / growth",
    "group": "ecology",
    "family": "teal"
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
    "id": "valve",
    "label": "Valve / flow control",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "vector",
    "label": "Vector",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "vector_store",
    "label": "Vector store",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "venn",
    "label": "Venn / sets",
    "group": "maths",
    "family": "teal"
  },
  {
    "id": "voice",
    "label": "Voice input",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "volcano",
    "label": "Volcano",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "wafer",
    "label": "Wafer",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "wafer_test",
    "label": "Wafer test / probe",
    "group": "manufacturing",
    "family": "blue"
  },
  {
    "id": "wait",
    "label": "Wait / delay",
    "group": "process",
    "family": "amber"
  },
  {
    "id": "warehouse",
    "label": "Warehouse / inbound",
    "group": "operations",
    "family": "amber"
  },
  {
    "id": "water_cycle",
    "label": "Water cycle",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "waterfall",
    "label": "Waterfall",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "wave",
    "label": "Wave",
    "group": "physics",
    "family": "teal"
  },
  {
    "id": "wearable",
    "label": "Wearable interface",
    "group": "frontend",
    "family": "blue"
  },
  {
    "id": "welding",
    "label": "Welding",
    "group": "manufacturing",
    "family": "amber"
  },
  {
    "id": "well",
    "label": "Well / water supply",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "wetland",
    "label": "Wetland",
    "group": "ecology",
    "family": "teal"
  },
  {
    "id": "whiteboard",
    "label": "Whiteboard / explanation",
    "group": "learning",
    "family": "teal"
  },
  {
    "id": "wind",
    "label": "Wind",
    "group": "earth",
    "family": "blue"
  },
  {
    "id": "wind_turbine",
    "label": "Wind turbine",
    "group": "resources",
    "family": "blue"
  },
  {
    "id": "worker",
    "label": "Background worker",
    "group": "architecture",
    "family": "violet"
  },
  {
    "id": "working_memory",
    "label": "Working memory / scratchpad",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "world_model",
    "label": "World model / simulation",
    "group": "cognition",
    "family": "teal"
  },
  {
    "id": "zoom_scale",
    "label": "Zoom / scale",
    "group": "learning",
    "family": "teal"
  }
];

// Physical examples show material/energy transfer. Other authored stories are events.
// Root's adapter may refine individual connections while preserving their direction.
for (const scene of SCENES) scene.edgeKind = ['lastmile','fab','chip','lesson','water','netzero'].includes(scene.id) ? 'transfer' : scene.id === 'arch' || scene.id === 'rag' ? 'request' : 'event';
