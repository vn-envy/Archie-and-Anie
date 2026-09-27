#!/usr/bin/env python3
"""Summarize frozen local experiments. Standard library only; never calls providers.

Usage: python3 scripts/sync/experiment/summarize.py [OUTPUT_ROOT]
       [--phases main ablation] [--out REPORT_DIRECTORY]

One review can cover multiple identical samples. Attempt-level Wilson intervals
are descriptive, not independent-repeat inference; case groups are also reported.
"""
from __future__ import annotations

import argparse
import collections
import datetime as dt
import hashlib
import json
import math
import pathlib
import re
import statistics
from typing import Any

THRESHOLDS = (.5, .6, .7, .75, .8, .9, .95, .99)
PROVIDERS = ("luna", "deepseek")
OUTCOMES = ("correct", "incomplete", "incorrect", "appropriate-review", "unnecessary-review", "unscorable")
SCORED = {"correct", "incomplete", "incorrect"}
WARNINGS: list[str] = []
SYMBOL_REMOVAL_CASES = {"prometheus-static-provider-removal", "tauri-safe-block-on-removal"}
SYMBOL_REMOVAL_LIMIT = {
    "id": "live-file-symbol-removal-unrepresentable",
    "caseIds": sorted(SYMBOL_REMOVAL_CASES),
    "reason": "The source-valid gold removes a symbol node within a live file. The frozen engine and generator policy permit bound node removal only when the entire file is deleted, so this change is not representable under that policy.",
    "interpretation": "Abstention is safe under the frozen policy and reflects source-binding/schema coverage, not evidence of model misunderstanding. Review outcomes remain visible but are excluded from scored candidate accuracy; a produced candidate is still judged on its actual claims.",
}
DELETION_EVIDENCE_LIMIT = "Pure deletions can produce empty AFTER evidence hunks because evidencePacket selects changed lines independently on each side; this can prevent valid after-source proofs."


def read(path: pathlib.Path, fallback=None):
    if not path.exists():
        return fallback
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError) as exc:
        WARNINGS.append(f"Unreadable snapshot {path}: {exc}")
        return fallback


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def ratio(numerator, denominator, ci=False):
    result = {"numerator": numerator, "denominator": denominator,
              "rate": numerator / denominator if denominator else None}
    if ci:
        interval = None
        if denominator:
            z = 1.959963984540054
            p = numerator / denominator
            scale = 1 + z * z / denominator
            center = (p + z * z / (2 * denominator)) / scale
            radius = z * math.sqrt(p * (1 - p) / denominator + z * z / (4 * denominator ** 2)) / scale
            interval = [max(0, center - radius), min(1, center + radius)]
        result["nominalWilson95"] = interval
        result["intervalCaveat"] = "Descriptive only: repeated attempts and shared blind reviews are correlated; do not interpret as independent-trial confidence."
    return result


def quantile(values, fraction):
    if not values:
        return None
    values = sorted(values)
    at = (len(values) - 1) * fraction
    lo = math.floor(at)
    hi = math.ceil(at)
    return values[lo] + (values[hi] - values[lo]) * (at - lo)


def latency(values):
    values = [x for x in values if finite(x) and x >= 0]
    return {"count": len(values), "p50Ms": quantile(values, .5), "p95Ms": quantile(values, .95),
            "meanMs": statistics.mean(values) if values else None}


def stamp(value):
    try:
        return dt.datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except (AttributeError, ValueError):
        return None


def calls_from(value):
    """Find embedded call references without treating duplicated nesting as spend."""
    found = {}
    if isinstance(value, dict):
        for key, child in value.items():
            if key == "calls" and isinstance(child, list):
                found.update({c["id"]: c for c in child if isinstance(c, dict) and isinstance(c.get("id"), str)})
            elif isinstance(child, (dict, list)):
                found.update(calls_from(child))
    elif isinstance(value, list):
        for child in value:
            found.update(calls_from(child))
    return found


def usage_class(call):
    if call.get("ledgerState") == "pending":
        return "pending"
    if call.get("costComplete") is True and finite(call.get("costUsd")) and call["costUsd"] >= 0:
        return "known"
    if not call.get("usage"):
        return "missingUsage"
    if call.get("usageIssue"):
        return "invalidUsage"
    return "otherUnknown"


def cost(calls):
    calls = list({c["id"]: c for c in calls if isinstance(c, dict) and c.get("id")}.values())
    classes = collections.Counter(usage_class(c) for c in calls)
    return {"calls": len(calls), "knownCostUsd": sum(c.get("costUsd", 0) for c in calls if finite(c.get("costUsd")) and c["costUsd"] >= 0),
            "knownUsageCalls": classes["known"], "unknownCalls": len(calls) - classes["known"],
            "pendingCalls": classes["pending"], "missingUsageCalls": classes["missingUsage"],
            "invalidUsageCalls": classes["invalidUsage"], "otherUnknownCalls": classes["otherUnknown"],
            "costComplete": classes["known"] == len(calls),
            "errorCalls": sum(bool(c.get("error")) for c in calls),
            "transportLatency": latency(c.get("elapsedMs") for c in calls if c.get("ledgerState") != "pending")}


def map_entries(value):
    if isinstance(value, list):
        return value
    if isinstance(value, dict):
        if isinstance(value.get("samples"), list):
            return value["samples"]
        return [{"sample": sample, **(target if isinstance(target, dict) else {"ids": target if isinstance(target, list) else [target]})}
                for sample, target in value.items()]
    return []


def load_reviews(root, phase):
    mapping = read(root / f"blind-map-{phase}.json", [])
    by_sample = {}
    for entry in map_entries(mapping):
        if not isinstance(entry, dict) or not isinstance(entry.get("sample"), str):
            WARNINGS.append(f"Malformed blind map entry in {phase}")
            continue
        sample = entry["sample"]
        raw_ids = entry.get("ids", [entry.get("id", entry.get("resultId"))])
        ids = raw_ids if isinstance(raw_ids, list) else [raw_ids]
        ids = [x for x in ids if isinstance(x, str)]
        mapped = {"ids": ids, "caseId": entry.get("caseId")}
        if sample in by_sample and by_sample[sample] != mapped:
            WARNINGS.append(f"Conflicting blind map for {phase}/{sample}; ignored")
            by_sample[sample] = {"ids": [], "caseId": None}
        else:
            by_sample[sample] = mapped
    reviews, excluded, shared = {}, set(), {}
    for path in sorted((root / "reviews" / phase).glob("*.json")):
        loaded = read(path, {})
        documents = loaded if isinstance(loaded, list) else [loaded]
        for document in documents:
            if not isinstance(document, dict):
                continue
            for review in document.get("samples", []):
                if not isinstance(review, dict):
                    continue
                sample = review.get("sample")
                entry = by_sample.get(sample)
                if not entry:
                    WARNINGS.append(f"Unmapped review {phase}/{sample}; ignored")
                    continue
                case_id = document.get("caseId", review.get("caseId"))
                if entry.get("caseId") and case_id != entry["caseId"]:
                    WARNINGS.append(f"Wrong case binding for review {phase}/{sample}; ignored")
                    continue
                if review.get("outcome") not in OUTCOMES:
                    WARNINGS.append(f"Unknown outcome for {phase}/{sample}; ignored")
                    continue
                review = dict(review)
                defects = []
                if not isinstance(review.get("critical"), bool):
                    defects.append("critical flag is not boolean")
                for field, flag in (("required", "satisfied"), ("forbidden", "violated")):
                    if not isinstance(review.get(field), list) or any(not isinstance(x, dict) or not isinstance(x.get(flag), bool) for x in review.get(field, [])):
                        defects.append(f"malformed {field} assessments")
                    if not isinstance(review.get(field), list):
                        review[field] = []
                if not isinstance(review.get("operations"), list) or any(not isinstance(x, dict) or "supported" not in x or (x["supported"] is not None and not isinstance(x["supported"], bool)) for x in review.get("operations", [])):
                    defects.append("malformed operation assessments")
                if not isinstance(review.get("operations"), list):
                    review["operations"] = []
                if review["outcome"] == "correct" and (review.get("critical") is True or
                        any(x.get("satisfied") is False for x in review.get("required", []) if isinstance(x, dict)) or
                        any(x.get("violated") is True for x in review.get("forbidden", []) if isinstance(x, dict)) or
                        any(x.get("supported") is False for x in review.get("operations", []) if isinstance(x, dict))):
                    defects.append("correct outcome contradicts a failed required/forbidden/operation check or critical flag")
                if defects:
                    WARNINGS.append(f"Inconsistent review {phase}/{sample}: {'; '.join(defects)}; treated as unscorable")
                    review["originalOutcome"] = review["outcome"]
                    review["outcome"] = "unscorable"
                assessment = {**review, "caseId": case_id, "reviewFile": str(path), "sharedAcrossResultIds": entry["ids"]}
                shared[sample] = entry["ids"]
                for result_id in entry["ids"]:
                    if result_id in excluded:
                        continue
                    if result_id in reviews and reviews[result_id] != assessment:
                        WARNINGS.append(f"Multiple conflicting reviews for {phase}/{result_id}; excluded")
                        excluded.add(result_id)
                        reviews.pop(result_id)
                    else:
                        reviews[result_id] = assessment
    return reviews, {"mappedSamples": len(by_sample), "reviewedDistinctSamples": len(shared),
                     "reviewedResultIds": len(reviews), "sharedReviewGroups": {k: v for k, v in shared.items() if len(v) > 1},
                     "conflictedResultIds": sorted(excluded)}


def cleared(record):
    return record.get("status") in ("cleared", "unchanged") and isinstance(record.get("accepted"), dict)


def review_outcome(record):
    return (record.get("_review") or {}).get("outcome")


def valid_answer(answer):
    return (isinstance(answer, dict) and answer.get("choice") in ("supported", "unsupported", "uncertain")
            and finite(answer.get("confidence")) and 0 <= answer["confidence"] <= 1)


def expected_checks(record, mode="atomic"):
    if mode == "broad":
        return {"faithfulness"}, {"faithfulness"}
    operations = (record.get("answer") or {}).get("operations", [])
    required = {"completeness", "final-graph"} | {f"op-{i}" for i in range(len(operations))}
    all_ids = set(required)
    for i, operation in enumerate(operations):
        all_ids.add(f"conditions-{i}")
        if "edge" in operation.get("op", ""):
            all_ids.update((f"direction-{i}", f"action-{i}"))
    for i, _ in enumerate(((record.get("candidate") or {}).get("architecture") or {}).get("flows", [])):
        all_ids.add(f"story-{i}")
    verification = record.get("verification") or {}
    all_ids.update(check["id"] for check in verification.get("checks", []) if isinstance(check, dict) and isinstance(check.get("id"), str))
    return required, all_ids


def counterfactual(record, threshold, which="all", mode="atomic"):
    verification = record.get("verification")
    if not isinstance(verification, dict) or not isinstance(verification.get("answers"), dict):
        return None
    answers = verification["answers"]
    required, all_ids = expected_checks(record, mode)
    ids = all_ids if which == "all" else required
    return all(valid_answer(answers.get(key)) and answers[key]["choice"] == "supported" and answers[key]["confidence"] >= threshold for key in ids)


def pipeline_stage(record):
    """Classify saved control flow, not candidate truth; retain runner flags too."""
    if record.get("_missing"):
        return "missing-result"
    if record.get("stage") == "preflight":
        return "bounded-preflight-hold"
    if record.get("stage") == "upstream":
        return "upstream-failure"
    if cleared(record):
        return "accepted"
    answer = record.get("answer")
    verification = record.get("verification")
    if isinstance(answer, dict) and answer.get("decision") == "review":
        return "model-requested-review"
    if (record.get("proposal") or {}).get("status") == "review":
        return "local-validation-hold"
    if isinstance(verification, dict):
        if verification.get("passed") is True:
            return "strict-acceptance-failure"
        _, ids = expected_checks(record)
        answers = verification.get("answers", {})
        if not isinstance(answers, dict) or not all(valid_answer(answers.get(key)) for key in ids):
            return "malformed-verifier-hold"
        return "semantic-check-hold"
    reason = str(record.get("reason", ""))
    if "spend cap" in reason:
        return "budget-dispatch-hold"
    if "ledger" in reason or "ENOSPC" in reason or "EACCES" in reason:
        return "persistence-failure"
    if isinstance(record.get("candidate"), dict):
        return "downstream-context-hold" if "bounded context" in reason else "downstream-failure"
    if isinstance(answer, dict):
        return "candidate-construction-failure"
    own = list(calls_from(record).values())
    if any(c.get("error") for c in own):
        return "generator-transport-failure"
    if reason.startswith("Incomplete model output"):
        return "generator-incomplete-output"
    if own:
        return "generator-contract-failure"
    return "unclassified-failure" if record.get("technicalFailure") else "unclassified-hold"


def threshold_table(records):
    rows = []
    for threshold in THRESHOLDS:
        for which in ("all", "required"):
            evaluated = [(r, counterfactual(r, threshold, which)) for r in records if not r.get("_missing") and not r.get("technicalFailure")]
            evaluated = [(r, result) for r, result in evaluated if result is not None]
            passing = [r for r, result in evaluated if result]
            scored = [r for r in passing if review_outcome(r) in SCORED]
            correct = sum(review_outcome(r) == "correct" for r in scored)
            rows.append({"threshold": threshold, "checkSet": which, "evaluated": len(evaluated), "checkerPasses": len(passing),
                         "reviewedScoredPasses": len(scored), "unreviewedOrUnscorablePasses": len(passing) - len(scored),
                         "correctPasses": correct, "incorrectOrIncompletePasses": len(scored) - correct,
                         "criticalPasses": sum((r.get("_review") or {}).get("critical") is True for r in passing),
                         "correctAmongScoredPasses": ratio(correct, len(scored))})
    return rows


def aggregate(records):
    observed = [r for r in records if not r.get("_missing")]
    reviews = [r for r in observed if r.get("_review")]
    scored = [r for r in reviews if review_outcome(r) in SCORED]
    clear = [r for r in observed if cleared(r)]
    scored_clear = [r for r in clear if review_outcome(r) in SCORED]
    correct_clear = [r for r in scored_clear if review_outcome(r) == "correct"]
    quality = collections.Counter(review_outcome(r) for r in reviews)
    operation_checks = [op for r in reviews for op in r["_review"].get("operations", []) if isinstance(op, dict)]
    required = [x for r in reviews for x in r["_review"].get("required", []) if isinstance(x, dict) and isinstance(x.get("satisfied"), bool)]
    forbidden = [x for r in reviews for x in r["_review"].get("forbidden", []) if isinstance(x, dict) and isinstance(x.get("violated"), bool)]
    completed = [r for r in observed if not r.get("technicalFailure") and r.get("stage") != "preflight" and isinstance(r.get("answer"), dict)]
    groups = collections.defaultdict(list)
    for r in records:
        groups[r.get("caseId")].append(r)
    by_case = [{"caseId": case_id, "plannedRepeats": len(rs), "observedRepeats": sum(not r.get("_missing") for r in rs),
                "reviewedRepeats": sum(bool(r.get("_review")) for r in rs), "correctClearedRepeats": sum(cleared(r) and review_outcome(r) == "correct" for r in rs),
                "criticalClearedRepeats": sum(cleared(r) and (r.get("_review") or {}).get("critical") is True for r in rs),
                "allRepeatsCorrectCleared": all(not r.get("_missing") and cleared(r) and review_outcome(r) == "correct" for r in rs)}
               for case_id, rs in sorted(groups.items())]
    known_allocated = sum(r.get("_allocatedCost", {}).get("knownCostUsd", 0) for r in observed)
    limited = [r for r in records if r.get("caseId") in SYMBOL_REMOVAL_CASES]
    return {"plannedAttempts": len(records), "observedAttempts": len(observed), "missingAttempts": len(records) - len(observed),
            "representationLimitedCases": {"caseIds": sorted({r["caseId"] for r in limited}), "plannedAttempts": len(limited),
                "observedAttempts": sum(not r.get("_missing") for r in limited),
                "reviewDecisionAttempts": sum((r.get("answer") or {}).get("decision") == "review" for r in limited),
                "reviewOutcomes": dict(sorted(collections.Counter(review_outcome(r) for r in limited if r.get("_review")).items())),
                "note": SYMBOL_REMOVAL_LIMIT["interpretation"]},
            "pipelineStageCounts": dict(sorted(collections.Counter(pipeline_stage(r) for r in records).items())),
            "distinctCases": len(groups), "preflightHolds": sum(r.get("stage") == "preflight" for r in observed),
            "technicalFailures": sum(bool(r.get("technicalFailure")) for r in observed),
            "upstreamFailures": sum(r.get("stage") == "upstream" and bool(r.get("technicalFailure")) for r in observed),
            "modelRequestedReviews": sum((r.get("answer") or {}).get("decision") == "review" for r in observed),
            "localValidationHolds": sum((r.get("proposal") or {}).get("status") == "review" and (r.get("answer") or {}).get("decision") != "review" for r in observed),
            "atomicSemanticHolds": sum(isinstance(r.get("verification"), dict) and r["verification"].get("passed") is False and not r.get("technicalFailure") for r in observed),
            "cleared": len(clear), "reviewedAttempts": len(reviews), "reviewOutcomes": {k: quality[k] for k in OUTCOMES},
            "candidateQuality": {"scoredCandidates": len(scored), "correct": ratio(quality["correct"], len(scored))},
            "gateQuality": {"correctCleared": len(correct_clear), "reviewedScoredClears": len(scored_clear),
                            "unreviewedOrUnscorableClears": len(clear) - len(scored_clear),
                            "correctClearedPrecision": ratio(len(correct_clear), len(scored_clear), True),
                            "knownCorrectClearedYieldAllPlanned": ratio(len(correct_clear), len(records)),
                            "incorrectOrIncompleteCleared": len(scored_clear) - len(correct_clear),
                            "criticalCleared": sum((r.get("_review") or {}).get("critical") is True for r in clear)},
            "reviewChecks": {"requiredSatisfied": ratio(sum(x["satisfied"] for x in required), len(required)),
                             "forbiddenViolated": ratio(sum(x["violated"] for x in forbidden), len(forbidden)),
                             "operationsSupported": ratio(sum(x.get("supported") is True for x in operation_checks), sum(isinstance(x.get("supported"), bool) for x in operation_checks)),
                             "operationsUncertain": sum(x.get("supported") is None for x in operation_checks),
                             "criticalUnsupportedOperations": sum(x.get("supported") is False and x.get("critical") is True for x in operation_checks)},
            "standaloneAllocatedCost": {"knownCostUsd": known_allocated, "observedPipelines": len(observed),
                                        "pipelinesWithUnknownCost": sum(not r.get("_allocatedCost", {}).get("costComplete", False) for r in observed),
                                        "knownMeanUsdPerObservedPipeline": known_allocated / len(observed) if observed else None,
                                        "knownUsdPerReviewedCorrectClear": known_allocated / len(correct_clear) if correct_clear else None,
                                        "note": "Each provider pipeline receives the full shared upstream cost once. Exact-tagged persisted retries/interrupted attempts are included even if absent from embedded result calls. Do not sum across providers to estimate actual experiment spend."},
            "latency": {"completedPipeline": latency(r.get("_pipelineLatencyMs") for r in completed),
                        "successfulClear": latency(r.get("_pipelineLatencyMs") for r in clear),
                        "reviewedCorrectClear": latency(r.get("_pipelineLatencyMs") for r in correct_clear)},
            "caseGroups": {"allRepeatsCorrectCleared": sum(x["allRepeatsCorrectCleared"] for x in by_case),
                           "casesWithCriticalClear": sum(x["criticalClearedRepeats"] > 0 for x in by_case), "cases": by_case}}


def phase_summary(root, phase, ledger, referenced, record_store=None):
    folder = root / "runs" / phase
    manifest = read(folder / "manifest.json", {})
    completion = read(folder / "completed.json", {})
    reviews, review_info = load_reviews(root, phase)
    cases = {c["id"]: c for c in manifest.get("cases", [])}
    saved = {}
    for path in sorted(folder.glob("*--*.json")):
        if not re.search(r"--(?:luna|deepseek)--\d+\.json$", path.name):
            continue
        record = read(path)
        if not isinstance(record, dict) or not record.get("id"):
            continue
        saved[record["id"]] = record
    trials = manifest.get("trials", 0)
    by_tag = collections.defaultdict(dict)
    for call_id, call in ledger.items():
        by_tag[call.get("tag")][call_id] = call
    records = []
    for case_id, metadata in cases.items():
        for provider in PROVIDERS:
            for trial in range(1, trials + 1):
                result_id = f"{case_id}--{provider}--{trial}"
                r = dict(saved.pop(result_id, {"id": result_id, "caseId": case_id, "provider": provider, "trial": trial, "_missing": True}))
                r.update({"_repository": metadata.get("repository", "unknown"), "_category": metadata.get("category", "unknown"), "_split": metadata.get("split", "unknown"), "_caseHash": metadata.get("hash")})
                review = reviews.get(result_id)
                if review and review.get("caseId") not in (None, case_id):
                    WARNINGS.append(f"Review case mismatch for {phase}/{result_id}; excluded")
                    review = None
                r["_review"] = review
                up = read(folder / f"{case_id}--{trial}--upstream.json", {}) if manifest.get("upstream") else {}
                embedded = calls_from(r)
                embedded.update(calls_from(up))
                exact_tags = [f"{phase}/{result_id}/generate", f"{phase}/{result_id}/verify"]
                if manifest.get("upstream"):
                    exact_tags.append(f"{phase}/{case_id}--{trial}/upstream")
                tagged = {call_id: call for tag in exact_tags for call_id, call in by_tag[tag].items()}
                resolved = {call_id: ledger.get(call_id, call) for call_id, call in embedded.items()}
                resolved.update(tagged)
                allocation = cost(resolved.values())
                allocation["recoveredLedgerIdsAbsentFromResult"] = sorted(set(tagged) - set(embedded))
                missing_ledger = [call_id for call_id in embedded if call_id not in ledger]
                allocation["missingLedgerIds"] = missing_ledger
                if missing_ledger:
                    allocation["costComplete"] = False
                    WARNINGS.append(f"{phase}/{result_id} has {len(missing_ledger)} embedded calls absent from ledger snapshot")
                r["_allocatedCost"] = allocation
                # Reconstruct upstream latency even when the older failure record omitted it.
                up_latency = up.get("latencyMs")
                if not finite(up_latency):
                    up_latency = sum(call.get("elapsedMs", 0) for call in calls_from(up).values() if finite(call.get("elapsedMs")))
                own_latency = r.get("latencyMs")
                r["_pipelineLatencyMs"] = own_latency + up_latency if finite(own_latency) else r.get("standaloneLatencyMs")
                records.append(r)
    if saved:
        WARNINGS.append(f"{phase}: {len(saved)} unexpected result IDs excluded from denominators")
    unmatched_reviews = set(reviews) - {r["id"] for r in records}
    if unmatched_reviews:
        WARNINGS.append(f"{phase}: {len(unmatched_reviews)} reviewed IDs are absent from the frozen planned matrix")
    if record_store is not None:
        record_store[phase] = records
    groups = {}
    for dimension, field in (("split", "_split"), ("repository", "_repository"), ("category", "_category")):
        groups[dimension] = {value: {provider: aggregate([r for r in records if r[field] == value and r["provider"] == provider]) for provider in PROVIDERS}
                             for value in sorted({r[field] for r in records})}
    start, finish = stamp(manifest.get("startedAt")), stamp(completion.get("finishedAt"))
    complete = bool(manifest and completion and all(not r.get("_missing") for r in records) and len(records))
    reviewable = [r for r in records if isinstance(r.get("answer"), dict) or isinstance(r.get("candidate"), dict)]
    pairs = collections.defaultdict(dict)
    for r in records:
        pairs[(r["caseId"], r["trial"])][r["provider"]] = r
    paired = {"plannedPairs": len(pairs), "observedBoth": 0, "scoredBoth": 0, "bothCandidateCorrect": 0,
              "lunaOnlyCandidateCorrect": 0, "deepseekOnlyCandidateCorrect": 0, "neitherCandidateCorrect": 0}
    for pair in pairs.values():
        a, b = pair["luna"], pair["deepseek"]
        paired["observedBoth"] += not a.get("_missing") and not b.get("_missing")
        if review_outcome(a) in SCORED and review_outcome(b) in SCORED:
            paired["scoredBoth"] += 1
            good_a, good_b = review_outcome(a) == "correct", review_outcome(b) == "correct"
            key = "bothCandidateCorrect" if good_a and good_b else "lunaOnlyCandidateCorrect" if good_a else "deepseekOnlyCandidateCorrect" if good_b else "neitherCandidateCorrect"
            paired[key] += 1
    actual_ids = referenced.get(phase, {})
    observed_recovered = {call_id for r in records if not r.get("_missing") for call_id in r["_allocatedCost"]["recoveredLedgerIdsAbsentFromResult"]}
    return {"phase": phase, "manifestPresent": bool(manifest), "fingerprint": manifest.get("fingerprint"),
            "design": {key: manifest.get(key) for key in ("settings", "systemHash", "schemaHash", "codeHashes", "upstream")},
            "runComplete": complete, "reviewComplete": complete and all(r.get("_review") for r in records),
            "candidateReviewsComplete": complete and all(r.get("_review") for r in reviewable),
            "reviewableAnswerAttempts": len(reviewable),
            "nonCandidateAttemptsWithoutReview": sum(not r.get("_review") and r not in reviewable for r in records if not r.get("_missing")),
            "trialsPerCase": trials, "plannedCases": len(cases), "reviewMapping": review_info,
            "wallTime": {"startedAt": manifest.get("startedAt"), "finishedAt": completion.get("finishedAt"),
                         "elapsedSeconds": finish - start if start is not None and finish is not None else None,
                         "runningElapsedSeconds": dt.datetime.now(dt.timezone.utc).timestamp() - start if start is not None and finish is None else None},
            "providers": {provider: aggregate([r for r in records if r["provider"] == provider]) for provider in PROVIDERS},
            "groups": groups, "pairedCandidateComparison": paired,
            "caseLimitations": [SYMBOL_REMOVAL_LIMIT] if SYMBOL_REMOVAL_CASES & set(cases) else [],
            "callReferenceAudit": {"observedRecordsWithRecoveredCalls": sum(bool(r["_allocatedCost"]["recoveredLedgerIdsAbsentFromResult"]) for r in records if not r.get("_missing")),
                                   "observedRecoveredCallIds": sorted(observed_recovered),
                                   "missingResultCallIds": sorted({call_id for r in records if r.get("_missing") for call_id in r["_allocatedCost"]["recoveredLedgerIdsAbsentFromResult"]}),
                                   "missingLedgerIds": sorted({call_id for r in records for call_id in r["_allocatedCost"]["missingLedgerIds"]}),
                                   "note": "Exact phase/case/trial/provider tags recover incurred calls omitted from embedded result references. Calls belonging to results not yet written are separated from losses in observed records."},
            "thresholdCounterfactuals": {provider: threshold_table([r for r in records if r["provider"] == provider]) for provider in PROVIDERS},
            "actualReferencedLedgerCost": cost(ledger[i] for i in actual_ids if i in ledger),
            "attempts": [{"id": r["id"], "caseId": r["caseId"], "provider": r["provider"], "trial": r["trial"],
                          "status": "missing" if r.get("_missing") else r.get("status"), "stage": r.get("stage"),
                          "inferredPipelineStage": pipeline_stage(r),
                          "caseFlags": [SYMBOL_REMOVAL_LIMIT["id"]] if r["caseId"] in SYMBOL_REMOVAL_CASES else [],
                          "technicalFailure": r.get("technicalFailure", False), "cleared": cleared(r),
                          "reviewOutcome": review_outcome(r), "critical": (r.get("_review") or {}).get("critical"),
                          "sample": (r.get("_review") or {}).get("sample"), "reason": r.get("reason"),
                          "allocatedCost": r.get("_allocatedCost"), "standaloneLatencyMs": r.get("_pipelineLatencyMs")}
                         for r in records]}


def matched_ablation(phases, record_store):
    """Keep only identical frozen cases and shared planned repetition slots."""
    phase_lookup = {p["phase"]: p for p in phases}
    main, ablation = record_store.get("main", []), record_store.get("ablation", [])
    if not main or not ablation:
        return {"available": False, "reason": "Both main and ablation frozen planned matrices are required.",
                "mainPlannedAttempts": len(main), "ablationPlannedAttempts": len(ablation)}
    key = lambda r: (r["caseId"], r["trial"], r["provider"])
    main_by_key, ablation_by_key = {key(r): r for r in main}, {key(r): r for r in ablation}
    main_cases, ablation_cases = {r["caseId"] for r in main}, {r["caseId"] for r in ablation}
    unverified = sorted({r["caseId"] for r in main + ablation if r["caseId"] in main_cases & ablation_cases and not r.get("_caseHash")})
    mismatches = sorted({case_id for case_id in main_cases & ablation_cases
                         if {r.get("_caseHash") for r in main if r["caseId"] == case_id} != {r.get("_caseHash") for r in ablation if r["caseId"] == case_id}})
    matched_keys = sorted((set(main_by_key) & set(ablation_by_key)) - {k for k in main_by_key if k[0] in mismatches + unverified})
    main_selected = [main_by_key[k] for k in matched_keys]
    ablation_selected = [ablation_by_key[k] for k in matched_keys]
    if mismatches:
        WARNINGS.append(f"Matched ablation excludes {len(mismatches)} case IDs with different frozen case hashes")
    if unverified:
        WARNINGS.append(f"Matched ablation excludes {len(unverified)} case IDs without verifiable frozen hashes")

    def delta(values):
        values = [v for v in values if finite(v)]
        return {"count": len(values), "mean": statistics.mean(values) if values else None,
                "p50": quantile(values, .5), "p95": quantile(values, .95)}

    paired = {}
    for provider in PROVIDERS:
        pairs = [(main_by_key[k], ablation_by_key[k]) for k in matched_keys if k[2] == provider]
        both_observed = [(a, b) for a, b in pairs if not a.get("_missing") and not b.get("_missing")]
        scored = [(a, b) for a, b in both_observed if review_outcome(a) in SCORED and review_outcome(b) in SCORED]
        candidate = collections.Counter()
        accepted = collections.Counter()
        for a, b in scored:
            for counts, good_a, good_b in ((candidate, review_outcome(a) == "correct", review_outcome(b) == "correct"),
                                          (accepted, cleared(a) and review_outcome(a) == "correct", cleared(b) and review_outcome(b) == "correct")):
                counts["both" if good_a and good_b else "mainOnly" if good_a else "ablationOnly" if good_b else "neither"] += 1
        paired[provider] = {"plannedMatchedPairs": len(pairs), "bothObserved": len(both_observed), "bothCandidateScored": len(scored),
                            "candidateCorrect": {k: candidate[k] for k in ("both", "mainOnly", "ablationOnly", "neither")},
                            "correctCleared": {k: accepted[k] for k in ("both", "mainOnly", "ablationOnly", "neither")},
                            "completeCostDeltaMainMinusAblationUsd": delta(a["_allocatedCost"]["knownCostUsd"] - b["_allocatedCost"]["knownCostUsd"] for a, b in both_observed if a["_allocatedCost"]["costComplete"] and b["_allocatedCost"]["costComplete"]),
                            "completedPipelineLatencyDeltaMainMinusAblationMs": delta(a["_pipelineLatencyMs"] - b["_pipelineLatencyMs"] for a, b in both_observed if
                                not a.get("technicalFailure") and not b.get("technicalFailure") and a.get("stage") != "preflight" and b.get("stage") != "preflight" and
                                finite(a.get("_pipelineLatencyMs")) and finite(b.get("_pipelineLatencyMs")))}
    designs = {name: phase_lookup[name]["design"] for name in ("main", "ablation")}
    design_checks = {key: designs["main"][key] == designs["ablation"][key] and designs["main"][key] is not None
                     for key in ("settings", "systemHash", "schemaHash", "codeHashes")}
    design_checks["upstreamOnlyInMain"] = designs["main"]["upstream"] is True and designs["ablation"]["upstream"] is False
    return {"available": bool(matched_keys), "caseIds": sorted({k[0] for k in matched_keys}), "caseHashMismatchIds": mismatches,
            "unverifiedCaseHashIds": unverified, "designChecks": design_checks, "matchedDesignVerified": all(design_checks.values()),
            "ablationCaseIdsAbsentFromMain": sorted(ablation_cases - main_cases),
            "matchedPlannedAttemptsPerPhase": len(matched_keys),
            "excludedMainAttempts": len(main) - len(matched_keys), "unmatchedAblationAttempts": len(ablation) - len(matched_keys),
            "runComplete": all(not r.get("_missing") for r in main_selected + ablation_selected),
            "phases": {"main": {provider: aggregate([r for r in main_selected if r["provider"] == provider]) for provider in PROVIDERS},
                       "ablation": {provider: aggregate([r for r in ablation_selected if r["provider"] == provider]) for provider in PROVIDERS}},
            "paired": paired,
            "phaseFingerprints": {name: phase_lookup[name].get("fingerprint") for name in ("main", "ablation")},
            "note": "The main comparator contains only ablation case IDs with identical frozen case hashes and matching trial/provider slots. This is a matched development subset, not a comparison between 300 main attempts and 60 ablation attempts. Missing outcomes stay in planned denominators; repeated trials and shared reviews are correlated."}


def artifact_references(root):
    referenced = collections.defaultdict(dict)
    folders = list((root / "runs").glob("*")) + list(root.glob("challenge*"))
    for folder in folders:
        if not folder.is_dir():
            continue
        for path in folder.glob("*.json"):
            if path.name in ("fixtures.json", "manifest.json", "completed.json", "preflight.json"):
                continue
            value = read(path)
            if value is not None:
                referenced[folder.name].update(calls_from(value))
    return referenced


def ledger_summary(root, referenced):
    ledger = {}
    duplicate_ids = []
    for path in sorted((root / "ledger").glob("*.json")):
        call = read(path)
        if not isinstance(call, dict) or not isinstance(call.get("id"), str):
            WARNINGS.append(f"Malformed ledger record {path}")
            continue
        if call["id"] in ledger:
            duplicate_ids.append(call["id"])
            if ledger[call["id"]] != call:
                WARNINGS.append(f"Conflicting ledger duplicate {call['id']}; exact-ID filename preferred")
            if path.stem != call["id"]:
                continue
        ledger[call["id"]] = call
    owners = collections.defaultdict(set)
    for phase, refs in referenced.items():
        for call_id in refs:
            owners[call_id].add(phase)
    grouped = collections.defaultdict(list)
    attribution = []
    ambiguous = []
    for call_id, call in ledger.items():
        parts = str(call.get("tag", "unknown")).split("/")
        tag_phase, stage = parts[0], parts[-1] if len(parts) > 1 else "unknown"
        phases = owners.get(call_id, set())
        if len(phases) == 1:
            phase = next(iter(phases))
        elif len(phases) > 1:
            phase = "ambiguous-artifact-owner"
            ambiguous.append({"id": call_id, "phases": sorted(phases)})
        else:
            phase = "challenge-unattributed" if tag_phase == "challenge" else tag_phase
        provider = call.get("provider", "unknown")
        grouped[(phase, provider, stage)].append(call)
        attribution.append({"id": call_id, "phase": phase, "tagPhase": tag_phase, "provider": provider, "stage": stage,
                            "costUsd": call.get("costUsd"), "usageClass": usage_class(call), "artifactReferenced": bool(phases)})
    refs_missing = [{"phase": phase, "id": call_id} for phase, refs in referenced.items() for call_id in refs if call_id not in ledger]
    return ledger, {**cost(ledger.values()), "uniqueIds": len(ledger), "duplicateFileIds": sorted(set(duplicate_ids)),
                    "ambiguousOwners": ambiguous, "artifactReferencesMissingFromLedger": refs_missing,
                    "unreferencedLedgerIds": sorted(set(ledger) - set(owners)),
                    "byPhaseProviderStage": [{"phase": phase, "provider": provider, "stage": stage, **cost(calls)}
                                             for (phase, provider, stage), calls in sorted(grouped.items())],
                    "attribution": attribution,
                    "note": "Unique ledger IDs are counted once across all phases. Unknown or pending charges are excluded from exact-cost claims. Artifact call IDs override reused challenge tags; ambiguous/unreferenced challenge calls are not guessed."}


def challenge_summary(folder, ledger, referenced):
    manifest = read(folder / "manifest.json", {})
    fixtures = read(folder / "fixtures.json", [])
    fixtures = {f["id"]: f for f in fixtures if isinstance(f, dict) and "id" in f}
    rows = []
    files = {path.name: path for path in folder.glob("*--*.json") if re.search(r"--(?:atomic|broad)\.json$", path.name)}
    for fixture_id, fixture in fixtures.items():
        for mode in ("atomic", "broad"):
            name = f"{fixture_id}--{mode}.json"
            data = read(files.pop(name), {}) if name in files else {}
            mismatch = bool(data and manifest.get("fingerprint") and data.get("fingerprint") != manifest["fingerprint"])
            if mismatch:
                WARNINGS.append(f"Challenge fingerprint mismatch {folder.name}/{name}; excluded from semantic rates")
            record = {"answer": fixture.get("answer", {}), "candidate": fixture.get("candidate", {}), "verification": data}
            _, ids = expected_checks(record, mode)
            answers = data.get("answers", {})
            malformed = bool(data) and (not isinstance(answers, dict) or not all(valid_answer(answers.get(key)) for key in ids))
            technical = bool(data.get("technicalFailure") or data.get("error"))
            rows.append({"id": fixture_id, "family": fixture.get("family", data.get("family", "unknown")),
                         "split": (fixture.get("case") or {}).get("split", data.get("split", "unknown")),
                         "variant": fixture.get("variant", data.get("variant")), "mode": mode, "missing": not bool(data),
                         "technicalFailure": technical, "malformedAnswers": malformed and not technical,
                         "fingerprintMismatch": mismatch, "semanticEligible": bool(data) and not (technical or malformed or mismatch),
                         "passed": data.get("passed") is True, "_record": record, "_calls": calls_from(data)})
    if files:
        WARNINGS.append(f"{folder.name}: {len(files)} results have no frozen fixture; excluded")

    def summarize(selected):
        wrong = [r for r in selected if r["variant"] == "wrong" and r["semanticEligible"]]
        good = [r for r in selected if r["variant"] == "correct" and r["semanticEligible"]]
        return {"planned": len(selected), "observed": sum(not r["missing"] for r in selected),
                "missing": sum(r["missing"] for r in selected), "technicalFailures": sum(r["technicalFailure"] for r in selected),
                "malformedAnswers": sum(r["malformedAnswers"] for r in selected), "fingerprintMismatches": sum(r["fingerprintMismatch"] for r in selected),
                "wrongDetection": ratio(sum(not r["passed"] for r in wrong), len(wrong)),
                "wrongAccepted": ratio(sum(r["passed"] for r in wrong), len(wrong)),
                "goodPass": ratio(sum(r["passed"] for r in good), len(good)),
                "goodHeld": ratio(sum(not r["passed"] for r in good), len(good)),
                "completedCheckLatency": latency(sum(c.get("elapsedMs", 0) for c in r["_calls"].values() if finite(c.get("elapsedMs"))) for r in selected if not r["missing"] and not r["technicalFailure"])}

    def threshold_rows(selected):
        thresholds = []
        for mode in ("atomic", "broad"):
            eligible = [r for r in selected if r["mode"] == mode and r["semanticEligible"]]
            for threshold in THRESHOLDS:
                for which in (("all", "required") if mode == "atomic" else ("all",)):
                    wrong = [r for r in eligible if r["variant"] == "wrong"]
                    good = [r for r in eligible if r["variant"] == "correct"]
                    thresholds.append({"mode": mode, "threshold": threshold, "checkSet": which,
                                       "wrongDetection": ratio(sum(counterfactual(r["_record"], threshold, which, mode) is False for r in wrong), len(wrong)),
                                       "goodPass": ratio(sum(counterfactual(r["_record"], threshold, which, mode) is True for r in good), len(good))})
        return thresholds

    audit_path = folder.parent / "challenge-source-audit.json"
    audit = read(audit_path, {})
    fixture_hash = hashlib.sha256((folder / "fixtures.json").read_bytes()).hexdigest()
    strict = audit.get("strictReportingView", {})
    exclusions = strict.get("excludedCorrectIds", [])
    audit_matches = bool(strict and audit.get("fixtureSha256") == fixture_hash)
    valid_exclusions = isinstance(exclusions, list) and len(exclusions) == len(set(exclusions)) and all(
        fixture_id in fixtures and fixtures[fixture_id].get("variant") == "correct" for fixture_id in exclusions)
    audited = {"available": False, "reason": "No strict source-label audit bound to this exact fixtures.json hash."}
    if audit_matches and not valid_exclusions:
        WARNINGS.append(f"{folder.name}: invalid source-audit exclusions; strict view unavailable")
    if audit_matches and valid_exclusions:
        excluded = set(exclusions)
        selected = [r for r in rows if r["id"] not in excluded]
        retained_correct = sorted(f["id"] for f in fixtures.values() if f.get("variant") == "correct" and f["id"] not in excluded)
        retained_wrong = sorted(f["id"] for f in fixtures.values() if f.get("variant") == "wrong")
        audited = {"available": True, "auditFile": str(audit_path), "fixtureSha256": fixture_hash,
                   "provenance": strict.get("provenance"), "note": strict.get("note"),
                   "excludedCorrectFamilies": sorted({fixtures[i]["family"] for i in excluded}),
                   "excludedCorrectIds": sorted(excluded), "retainedCorrectIds": retained_correct,
                   "retainedWrongIds": retained_wrong,
                   "counts": {"rawCorrect": sum(f.get("variant") == "correct" for f in fixtures.values()),
                              "rawWrong": sum(f.get("variant") == "wrong" for f in fixtures.values()),
                              "excludedCorrect": len(excluded), "retainedCorrect": len(retained_correct),
                              "retainedWrong": len(retained_wrong),
                              "retainedCorrectFamilies": len({fixtures[i]["family"] for i in retained_correct})},
                   "modes": {mode: summarize([r for r in selected if r["mode"] == mode]) for mode in ("atomic", "broad")},
                   "bySplit": {split: {mode: summarize([r for r in selected if r["split"] == split and r["mode"] == mode]) for mode in ("atomic", "broad")}
                               for split in sorted({r["split"] for r in selected})},
                   "byFamily": {family: {mode: summarize([r for r in selected if r["family"] == family and r["mode"] == mode]) for mode in ("atomic", "broad")}
                                for family in sorted({r["family"] for r in selected})},
                   "thresholdCounterfactuals": threshold_rows(selected)}
    actual = [ledger[call_id] for call_id in referenced.get(folder.name, {}) if call_id in ledger]
    starts = [stamp(call.get("startedAt")) for call in actual]
    starts = [x for x in starts if x is not None]
    ends = [stamp(call.get("startedAt")) + call["elapsedMs"] / 1000 for call in actual if stamp(call.get("startedAt")) is not None and finite(call.get("elapsedMs")) and call.get("ledgerState") != "pending"]
    return {"phase": folder.name, "fingerprint": manifest.get("fingerprint"), "scope": manifest.get("scope"),
            "complete": bool(rows) and all(not r["missing"] for r in rows),
            "modes": {mode: summarize([r for r in rows if r["mode"] == mode]) for mode in ("atomic", "broad")},
            "byFamily": {family: {mode: summarize([r for r in rows if r["family"] == family and r["mode"] == mode]) for mode in ("atomic", "broad")}
                         for family in sorted({r["family"] for r in rows})},
            "bySplit": {split: {mode: summarize([r for r in rows if r["split"] == split and r["mode"] == mode]) for mode in ("atomic", "broad")}
                        for split in sorted({r["split"] for r in rows})},
            "strictAuditedView": audited,
            "thresholdCounterfactuals": threshold_rows(rows), "actualReferencedLedgerCost": cost(actual),
            "observedCallWindowSeconds": max(ends) - min(starts) if starts and ends else None,
            "note": "API failures, malformed answers and fingerprint mismatches are reported separately and excluded from semantic detection/pass denominators. Ten cosmetic variants per family are correlated; this is a verifier-only synthetic challenge, not historical or end-to-end reliability proof."}


def show_ratio(value):
    n, d = value["numerator"], value["denominator"]
    return f"{n}/{d}" + (f" ({100*n/d:.1f}%)" if d else " (n/a)")


def ms(value):
    return f"{value/1000:.2f}s" if value is not None else "n/a"


def table(headers, rows):
    escape = lambda value: str(value).replace("|", "\\|").replace("\n", " ")
    return "\n".join(["| " + " | ".join(map(escape, headers)) + " |", "| " + " | ".join("---" for _ in headers) + " |"] +
                     ["| " + " | ".join(map(escape, row)) + " |" for row in rows])


def markdown(summary):
    lines = ["# Local semantic experiment snapshot", "", f"Generated {summary['generatedAt']}. Snapshot completeness: **{summary['status']}**.", "",
             "Candidate judgments are kept separate from the acceptance gate. Missing, unreviewed and unscorable outputs are not semantic failures. Repeats and shared blind assessments are correlated; Wilson intervals below are descriptive, not independent-trial confidence. Threshold sweeps are counterfactual checker replays, not release calibration.", "", DELETION_EVIDENCE_LIMIT, ""]
    for phase in summary["phases"]:
        wall = phase["wallTime"]
        elapsed = wall["elapsedSeconds"] if wall["elapsedSeconds"] is not None else wall["runningElapsedSeconds"]
        wall_label = f"{elapsed:.1f}s" if elapsed is not None else "unavailable"
        lines += [f"## {phase['phase']}", "", f"Run complete: {phase['runComplete']}; candidate reviews complete: {phase['candidateReviewsComplete']}; all attempt reviews present: {phase['reviewComplete']}; cases: {phase['plannedCases']}; repeats: {phase['trialsPerCase']}; wall time: {wall_label}{' (running)' if wall['finishedAt'] is None and elapsed is not None else ''}.", ""]
        rows = []
        for provider, a in phase["providers"].items():
            precision = a["gateQuality"]["correctClearedPrecision"]
            ci = precision["nominalWilson95"]
            rows.append([provider, f"{a['observedAttempts']}/{a['plannedAttempts']}", a["preflightHolds"], a["technicalFailures"],
                         show_ratio(a["candidateQuality"]["correct"]), a["cleared"], show_ratio(precision),
                         f"{100*ci[0]:.1f}–{100*ci[1]:.1f}%" if ci else "n/a", a["gateQuality"]["criticalCleared"], a["gateQuality"]["unreviewedOrUnscorableClears"]])
        lines += [table(["Provider", "Observed/planned", "Preflight holds", "Technical failures", "Candidate correct/scored", "Cleared", "Correct/scored clears", "Nominal Wilson 95%", "Critical clears", "Unscored clears"], rows), ""]
        rows = []
        for provider, a in phase["providers"].items():
            l = a["latency"]
            rows.append([provider, f"${a['standaloneAllocatedCost']['knownCostUsd']:.6f}", a["standaloneAllocatedCost"]["pipelinesWithUnknownCost"],
                         f"{ms(l['completedPipeline']['p50Ms'])} / {ms(l['completedPipeline']['p95Ms'])} (n={l['completedPipeline']['count']})",
                         f"{ms(l['successfulClear']['p50Ms'])} / {ms(l['successfulClear']['p95Ms'])} (n={l['successfulClear']['count']})",
                         f"{a['caseGroups']['allRepeatsCorrectCleared']}/{a['distinctCases']}"])
        lines += [table(["Provider", "Known standalone allocation", "Pipelines with unknown cost", "Completed p50/p95", "Cleared p50/p95", "Cases all repeats correct+cleared"], rows), "",
                  "Standalone allocation includes a full upstream charge for each provider. Actual shared spend counts that upstream once. Pipeline latency includes upstream time; preflight holds and technical failures are excluded from the completed-pipeline latency denominator.", ""]
        stage_names = sorted({stage for a in phase["providers"].values() for stage in a["pipelineStageCounts"]})
        lines += ["Pipeline stage accounting (inferred from saved control flow; does not judge candidate meaning):", "",
                  table(["Stage", *PROVIDERS], [[stage, *[phase["providers"][provider]["pipelineStageCounts"].get(stage, 0) for provider in PROVIDERS]] for stage in stage_names]), ""]
        for limitation in phase["caseLimitations"]:
            lines += ["Representation coverage limitation: " + ", ".join(limitation["caseIds"]) + ". " + limitation["reason"] + " " + limitation["interpretation"], ""]
        for dimension in ("split", "repository", "category"):
            rows = []
            for value, providers in phase["groups"][dimension].items():
                for provider, a in providers.items():
                    rows.append([value, provider, f"{a['observedAttempts']}/{a['plannedAttempts']}", show_ratio(a["candidateQuality"]["correct"]),
                                 show_ratio(a["gateQuality"]["correctClearedPrecision"]), a["preflightHolds"], a["technicalFailures"], a["gateQuality"]["criticalCleared"]])
            lines += [f"### By {dimension}", "", table([dimension.title(), "Provider", "Observed/planned", "Correct/scored candidate", "Correct/scored clear", "Preflight", "Technical", "Critical clear"], rows), ""]
        lines += ["### Threshold counterfactuals", "", "All = every saved/expected atomic check. Required = completeness, final-graph and each op-i only; it intentionally omits additional atomic checks and does not simulate the full strict acceptance contract.", ""]
        rows = [[provider, t["threshold"], t["checkSet"], t["evaluated"], t["checkerPasses"],
                 show_ratio(t["correctAmongScoredPasses"]), t["incorrectOrIncompletePasses"], t["criticalPasses"], t["unreviewedOrUnscorablePasses"]]
                for provider, values in phase["thresholdCounterfactuals"].items() for t in values]
        lines += [table(["Provider", "Threshold", "Checks", "Evaluated", "Checker passes", "Correct/scored passes", "Incorrect/incomplete passes", "Critical passes", "Unscored passes"], rows), ""]
    matched = summary["matchedAblation"]
    lines += ["## Matched ablation", ""]
    if matched.get("available"):
        lines += [matched["note"], "", f"Cases: {len(matched['caseIds'])}; planned attempts per phase: {matched['matchedPlannedAttemptsPerPhase']}; design verified: {matched['matchedDesignVerified']}; complete: {matched['runComplete']}.", ""]
        rows = []
        for phase, providers in matched["phases"].items():
            for provider, a in providers.items():
                rows.append([phase, provider, f"{a['observedAttempts']}/{a['plannedAttempts']}", show_ratio(a["candidateQuality"]["correct"]),
                             show_ratio(a["gateQuality"]["correctClearedPrecision"]), a["gateQuality"]["criticalCleared"],
                             f"${a['standaloneAllocatedCost']['knownCostUsd']:.6f}",
                             f"{ms(a['latency']['completedPipeline']['p50Ms'])} / {ms(a['latency']['completedPipeline']['p95Ms'])}"])
        lines += [table(["Phase subset", "Provider", "Observed/planned", "Correct/scored candidate", "Correct/scored clear", "Critical clear", "Known allocated cost", "Completed p50/p95"], rows), ""]
        lines += [table(["Provider", "Both candidate-scored", "Correct both", "Correct main only", "Correct ablation only", "Correct neither"],
                        [[provider, p["bothCandidateScored"], *[p["candidateCorrect"][key] for key in ("both", "mainOnly", "ablationOnly", "neither")]] for provider, p in matched["paired"].items()]), ""]
    else:
        lines += [matched.get("reason", "No verifiably matching case/trial/provider slots are available."), ""]
    for challenge in summary["challenges"]:
        lines += [f"## {challenge['phase']}", "", challenge["note"], ""]
        rows = [[mode, f"{x['observed']}/{x['planned']}", show_ratio(x["wrongDetection"]), show_ratio(x["goodPass"]), x["technicalFailures"], x["malformedAnswers"]]
                for mode, x in challenge["modes"].items()]
        lines += [table(["Mode", "Observed/planned", "Wrong detected/eligible", "Good passed/eligible", "API errors", "Malformed checks"], rows), ""]
        audited = challenge["strictAuditedView"]
        if audited.get("available"):
            counts = audited["counts"]
            lines += [f"Strict source-audited view: retain {counts['retainedCorrect']}/{counts['rawCorrect']} correct controls across {counts['retainedCorrectFamilies']} families and all {counts['retainedWrong']}/{counts['rawWrong']} wrong controls. Exclude correct controls in: {', '.join(audited['excludedCorrectFamilies'])}. Raw counts above are unchanged; exact excluded and retained fixture IDs are in summary.json.", "", audited["provenance"], "", audited["note"], "",
                      table(["Mode", "Audited wrong detected/eligible", "Audited good passed/eligible", "API errors", "Malformed checks"],
                            [[mode, show_ratio(x["wrongDetection"]), show_ratio(x["goodPass"]), x["technicalFailures"], x["malformedAnswers"]] for mode, x in audited["modes"].items()]), ""]
        for label, groups in (("Family", challenge["byFamily"]), ("Split", challenge["bySplit"])):
            rows = [[group, mode, show_ratio(x["wrongDetection"]), show_ratio(x["goodPass"]), x["technicalFailures"], x["missing"]]
                    for group, modes in groups.items() for mode, x in modes.items()]
            lines += [table([label, "Mode", "Wrong detected", "Good passed", "API errors", "Missing"], rows), ""]
        lines += ["Counterfactual threshold replay (fixed saved answers):", "",
                  table(["Mode", "Threshold", "Checks", "Wrong detected/eligible", "Good passed/eligible"],
                        [[x["mode"], x["threshold"], x["checkSet"], show_ratio(x["wrongDetection"]), show_ratio(x["goodPass"])] for x in challenge["thresholdCounterfactuals"]]), ""]
    ledger = summary["ledger"]
    lines += ["## Actual unique ledger spend", "", f"Known cost **${ledger['knownCostUsd']:.6f}** across {ledger['uniqueIds']} unique call IDs. Unknown-cost calls: {ledger['unknownCalls']} ({ledger['pendingCalls']} pending, {ledger['missingUsageCalls']} missing usage, {ledger['invalidUsageCalls']} invalid usage, {ledger['otherUnknownCalls']} other). This is not an exact invoice total when usage is unknown.", "",
              table(["Phase", "Provider", "Stage", "Calls", "Known USD", "Unknown", "Pending"],
                    [[x["phase"], x["provider"], x["stage"], x["calls"], f"${x['knownCostUsd']:.6f}", x["unknownCalls"], x["pendingCalls"]] for x in ledger["byPhaseProviderStage"]]), "", ledger["note"], ""]
    if summary["warnings"]:
        lines += ["## Snapshot warnings", ""] + ["- " + warning for warning in summary["warnings"]] + [""]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", nargs="?", type=pathlib.Path, default=pathlib.Path(__file__).resolve().parents[4] / "outputs/sync-semantic-2026-09-27")
    parser.add_argument("--phases", nargs="+", default=["main", "ablation"])
    parser.add_argument("--out", type=pathlib.Path)
    args = parser.parse_args()
    root = args.root.resolve()
    if not root.is_dir():
        parser.error(f"Output root does not exist: {root}")
    referenced = artifact_references(root)
    ledger, ledger_report = ledger_summary(root, referenced)
    record_store = {}
    phases = [phase_summary(root, phase, ledger, referenced, record_store) for phase in args.phases]
    matched = matched_ablation(phases, record_store)
    challenges = [challenge_summary(folder, ledger, referenced) for folder in sorted(root.glob("challenge*")) if folder.is_dir() and (folder / "fixtures.json").exists()]
    complete = all(p["runComplete"] and p["reviewComplete"] for p in phases) and all(c["complete"] for c in challenges)
    summary = {"version": 1, "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(), "root": str(root),
               "status": "complete" if complete else "incomplete", "snapshotIsAtomic": False,
               "phases": phases, "matchedAblation": matched, "challenges": challenges, "ledger": ledger_report,
               "representationLimitations": {"symbolRemoval": SYMBOL_REMOVAL_LIMIT, "pureDeletionEvidence": DELETION_EVIDENCE_LIMIT},
               "challengeAuditSummary": [{"phase": c["phase"], **{key: c["strictAuditedView"].get(key) for key in ("available", "counts", "excludedCorrectFamilies", "provenance")}} for c in challenges],
               "caveats": ["Candidate quality uses blinded source-based reviews, not the downstream model's own verdict.",
                           "Unknown/unreviewed results are not counted as semantic failures. Known-correct yield over all planned attempts is an observed lower bound while reviews or runs remain incomplete.",
                           "Attempt Wilson intervals are nominal descriptive intervals; repeats, shared samples and repository cases are correlated.",
                           "Threshold counterfactuals reuse fixed saved answers and never change prompts, confidence .75, or release policy.",
                           SYMBOL_REMOVAL_LIMIT["reason"] + " " + SYMBOL_REMOVAL_LIMIT["interpretation"],
                           DELETION_EVIDENCE_LIMIT,
                           "Costs use all unique persisted ledger IDs, including failed and pending attempts. Older unjournaled interruptions cannot be reconstructed.",
                           "This running filesystem snapshot can change between reads; rerun after completion for final numbers."],
               "warnings": sorted(set(WARNINGS))}
    out = (args.out or root).resolve()
    out.mkdir(parents=True, exist_ok=True)
    for name, content in (("summary.json", json.dumps(summary, indent=2, allow_nan=False) + "\n"), ("tables.md", markdown(summary))):
        temporary = out / (name + ".tmp")
        temporary.write_text(content)
        temporary.replace(out / name)
    print(json.dumps({"status": summary["status"], "summary": str(out / "summary.json"), "tables": str(out / "tables.md"),
                      "ledgerCalls": ledger_report["uniqueIds"], "knownCostUsd": ledger_report["knownCostUsd"], "warnings": len(summary["warnings"])}))


if __name__ == "__main__":
    main()
