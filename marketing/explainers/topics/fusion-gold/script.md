# How fusion turns mercury into *gold*: script and sources

**Founder-directed exception (22 Oct 2026).** The founder asked for a fast-paced explainer for X about a San Francisco
fusion startup's claim, the day after its thread: a company topic and fresh news, both outside the daily rules
(DAILY.md step 1.3). It is recorded in `topic.json` (`trend.exception`, `exception`) and the post carries the
not-affiliated disclaimer. On screen the startup is "a startup"; no company, drug brand or person is named.

Why now: on 21 October 2026 Marathon Fusion posted on X: "Mercury transmuted into stable gold, using fusion neutrons,
at 10x the record set by CERN in 2025" [M4], and in a second post gave medical isotopes as the reason [M5]. Coverage the
same and next day noted that it gave no amount and that nobody outside the company has checked it [N1][N2]. Its
preprints of February and March 2026 put a dollar value on a fusion neutron by what the neutron makes [M1][M3].

One cut: 9:16, about 2:18, under X's 2:20, so the same file posts on X (a founder window, `topic.json` `windows`).
`long.ts` mirrors the short and is never rendered.

## The world

A compact fusion machine on a plinth (a doughnut chamber cut open to a glowing plasma), with three target trays:
mercury, radium, molybdenum (plain trays, no hazard symbols). D + T dots fuse and a neutron streak leaves the chamber
(SLOWED). A magnifier on one nucleus shows one neutron in and two out, then the decay to gold-197 or actinium-225
(TIME-LAPSE). A log ruler of dollars per neutron and a log ruler of fusion gain carry the startup's economics. The
whole scene is SCHEMATIC; the hook carries UNVERIFIED COMPANY CLAIM.

## The cut, beat by beat

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| Mercury to gold | `hook` | A startup says fusion turned mercury into gold. By its math, gold is the cheap part. | MERCURY; UNVERIFIED COMPANY CLAIM | [M4] ("Mercury transmuted into stable gold, using fusion neutrons"); [N1][N2] (no amount, not independently verified); [M1] ("from electricity and gold (∼$10^-20/neutron) to actinium-225 (∼$10^-10/neutron)") |
| | `fuse` | Every deuterium-tritium fusion fires a neutron at about 17% of lightspeed. | D + T FUSE; 14.1 MeV | [I1] ("3H + 2H → 4He + n +17.6 MeV (neutron energy about 14.1 MeV)"); 17% derived (below) |
| | `knock` | It hits mercury-198: one neutron in, two out, leaving mercury-197. | MAGNIFIED; MERCURY-197 | [M2] ("198Hg (n, 2n) 197Hg"); [P1] |
| | `gold` | Mercury-197 decays into gold-197, the only stable gold: half in 2.7 days. | TIME-LAPSE; GOLD-197 | [M2] ("197Au, the only stable isotope of gold"; "T1/2 =64.1 h"); [I2] |
| Why fusion | `fast` | Mercury-198 needs neutrons above about 9 MeV. Fission makes few; every fusion makes one. | NEUTRON ENERGY; ABOVE ~9 MeV; FISSION; FUSION | [M2] ("this reaction has a threshold energy at ∼9 MeV, higher than the neutron energies available from either fission devices or D-D neutrons"; fission "peaking around 0.75 MeV, with very small emission near 7–8 MeV") |
| Aim at radium | `radium` | On paper, swap in radium-226: the same knock-out leaves radium-225. | MAGNIFIED; RADIUM-225 | [M3] ("226Ra(n, 2n) 225Ra"); [R1] ("The threshold value is 6.4 MeV") |
| | `actinium` | Within weeks it decays into actinium-225, an isotope in cancer-drug trials. | TIME-LAPSE; ACTINIUM-225; STARTUP: ~$500B/GRAM | [R1] ("Ra-225 (T1/2 = 14.9 days) promptly decays to Ac-225"); [V1] (Phase III trial); [M3] ("225Ac costs ≈$500000/µg") |
| A neutron's worth | `value` | Per neutron, the startup's math puts gold near electricity; actinium, about 3 billion times higher. | $ PER NEUTRON; ELECTRICITY ≈ GOLD; ACTINIUM-225 | [M1] Table I: electricity ≈ $3.0·10^-20 at $100/MWh, 197Au 2.6·10^-20, 225Ac 9.3·10^-11 |
| | `gain` | Their math: electricity pays far above breakeven; a medical-scan isotope, far below. | ELECTRICITY 10-22×; GOLD ~3-4×; MOLYBDENUM-99 0.001×; BEST MAGNETIC ~0.6× | [M1] ("Electricity-only breakeven occurs at Q≈10-22"; gold co-production "reduces" it to about 3-4; "99Mo ... is profitable" near Q 0.001); [E1] (JET 1997, Q "from 0.40 to 0.64"); [W1] (technetium-99m in about 80% of scans) |
| The plan | `plan` | Their plan: medical isotopes from small machines first, gold to help fund big ones. | ISOTOPES: FIRST; GOLD: LATER | [M1] (the "neutron ladder"); [M5] |

## Numbers and how they were rounded

- **14.1 MeV** [I1]. **About 17% of lightspeed**: derived; a 14.1 MeV neutron (rest mass 939.6 MeV) has γ = 1.0150 and
  β = 0.171.
- **2.7 days**: mercury-197's half-life, 64.1 h [M2][I2]; "half in 2.7 days" is that half-life.
- **About 9 MeV**: mercury-198's (n,2n) threshold [M2]. The brief's "about 6 MeV" is radium-226's threshold (6.4 MeV
  [R1]), so the video uses 9 for mercury.
- **Within weeks**: radium-225's half-life, 14.9 days [R1].
- **~$500B a gram** (labelled STARTUP): the startup's price, $500,000 per microgram [M3]; Table I's $5.0·10^14 per kg
  [M1] ÷ 1,000 = $5·10^11 per gram. The brief's "tens of billions" rested on an unsourced $1,200-2,500 per millicurie
  price and is not used.
- **About 3 billion times**: $9.3·10^-11 ÷ $3.0·10^-20 = 3.1·10^9, with electricity at $100/MWh [M1].
- **10-22×, ~3-4×, 0.001×**: the startup's break-even gains [M1], attributed in the caption ("Their math").
- **~0.6× (best magnetic)**: JET's 1997 peak, Q 0.40-0.64 [E1]; JET held about 0.33 for 5 s in 2021 [E2]. Laser fusion
  at NIF reached a target gain of 4.13 [L1], but that counts the laser light on the target, not the grid power, so the
  marker is labelled MAGNETIC.

## What the brief claimed that the video corrected

- "just turned mercury into real gold": the startup's own claim, with no amount and no outside check [N1][N2]; tagged
  UNVERIFIED COMPANY CLAIM, and the caption says "says".
- "needs neutrons above about 6 MeV": about 9 MeV for mercury-198 [M2]; 6.4 MeV is radium's [R1].
- "tens of billions of dollars a gram": about $500 billion a gram by the startup's price [M3]; the $1,200-2,500 per
  millicurie range could not be sourced and is dropped.
- "The best result so far, at JET, was about a third": JET held about 0.33 for 5 s (2021) [E2] and peaked near 0.6
  (1997) [E1]; the video shows the magnetic peak, labelled as such.
- "Pluvicto ... did $1.9 billion": nearly $2 billion in 2025 [V2]; drug names stay off screen, so this is not used.
- "about a $700 billion a year market": the startup's figure [M1]; the World Gold Council put 2025 demand at $555 billion
  [G1]. Not on screen.

## Left out on purpose

Drug brand names and any medical claim (no cure, treatment or approval implied: actinium-225 is "an isotope in
cancer-drug trials"); the company's name on screen; weapons, enrichment and handling of radioactive material; the
3 MW molybdenum-99 machine, the 2 TW gold figure and the trial count (true as the startup's estimates, cut for a fast
2:18); the radioactive gold mixed with fresh gold, which the startup's paper says must be stored about 14 years [M2].

## Sources

- **[M1]** Marathon Fusion (arXiv preprint), The Value and Cost of Fusion Neutrons (28 Feb 2026): per-neutron values, break-even gains, the plan.
- **[M2]** Marathon Fusion (arXiv preprint), Scalable Chrysopoeia via (n,2n) Reactions Driven by Deuterium-Tritium Fusion Neutrons (3 Aug 2025): the mercury reaction, threshold, half-life, fission spectrum.
- **[M3]** Marathon Fusion (arXiv preprint), Isotope Production in Fusion Systems (22 Mar 2026): the radium route, actinium-225's price.
- **[M4]** Marathon Fusion, post on X announcing mercury transmuted into gold (21 Oct 2026).
- **[M5]** Marathon Fusion, post on X on medical isotopes and radiotherapy trials (21 Oct 2026).
- **[N1]** RuntimeWire, Marathon Fusion gold claim and isotope enrichment (21 Oct 2026).
- **[N2]** Business Today, Mercury to gold: Marathon Fusion claims 10x CERN record (22 Oct 2026).
- **[I1]** IAEA, Neutron Generators for Analytical Purposes (2012): 14.1 MeV.
- **[I2]** IAEA Nuclear Data Section, LiveChart, mercury-197 (accessed 22 Oct 2026).
- **[P1]** Palvanov et al., Acta Physica Polonica B Proceedings Supplement (2023): 198Hg(n,2n), Q −8.49 MeV.
- **[R1]** Iwahashi et al., Processes (22 Jun 2022): 226Ra(n,2n) threshold 6.4 MeV; Ra-225 half-life 14.9 days.
- **[V1]** Novartis, Phase III trial of an actinium-225 therapy in metastatic prostate cancer, NCT06855277 (updated 15 Oct 2026).
- **[V2]** Novartis, Full-year 2025 results (4 Feb 2026).
- **[E1]** EUROfusion, Keilhacker et al., High Fusion Performance from Deuterium-Tritium Plasmas in JET (Oct 1998).
- **[E2]** Nature, Nuclear-fusion reactor smashes energy record (17 Feb 2022).
- **[L1]** Lawrence Livermore National Laboratory, Achieving Fusion Ignition (accessed 22 Oct 2026).
- **[W1]** World Nuclear Association, Radioisotopes in Medicine (updated 9 Oct 2026).
- **[G1]** World Gold Council, Gold Demand Trends Full Year 2025 (29 Jan 2026).
