#!/usr/bin/env python3
"""Prepare a YouTube MASTER brief for manual entry into Research Intelligence.

This adapter intentionally does not create Research IDs, write browser storage,
call APIs, or emit Creator's native import envelope. Research Intelligence must
save the record and export its own Creator連携JSON so existing IDs and ledgers
remain authoritative.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

ALLOWED_STATUSES = {"NOT_STARTED", "IN_PROGRESS", "READY_FOR_REVIEW", "HOLD", "APPROVED_FOR_HANDOFF", "PRODUCTION_COMPLETE", "PUBLISHED"}
QA_KEYS = ("factual_accuracy", "rights", "originality", "audio", "captions", "visual", "accessibility")


class HandoffError(ValueError):
    pass


def _text(value: Any, field: str, *, required: bool = False) -> str:
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise HandoffError(f"{field} must be a string")
    if required and not value.strip():
        raise HandoffError(f"{field} is required")
    return value.strip()


def prepare(payload: dict[str, Any], *, case_id: str, strategy_id: str) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise HandoffError("payload must be an object")
    if not case_id.strip() or not strategy_id.strip():
        raise HandoffError("existing Research case_id and strategy_id are required; IDs are never generated")
    if payload.get("status") not in ALLOWED_STATUSES:
        raise HandoffError("unsupported YouTube handoff status")
    if not _text(payload.get("content_id"), "content_id", required=True):
        raise HandoffError("content_id is required")
    if not isinstance(payload.get("script"), dict) or not isinstance(payload["script"].get("scenes"), list):
        raise HandoffError("script.scenes must be an array")
    if not isinstance(payload.get("metadata"), dict):
        raise HandoffError("metadata must be an object")
    if not isinstance(payload.get("qa"), dict):
        raise HandoffError("qa must be an object")
    if not isinstance(payload.get("asset_requirements"), list):
        raise HandoffError("asset_requirements must be an array")

    qa = payload["qa"]
    qa_states = {key: qa.get(key, "NOT_RUN") for key in QA_KEYS}
    if any(value not in {"PASS", "HOLD", "NOT_RUN"} for value in qa_states.values()):
        raise HandoffError("QA states must be PASS, HOLD, or NOT_RUN")
    assets = payload["asset_requirements"]
    if any(not isinstance(a, dict) for a in assets):
        raise HandoffError("each asset requirement must be an object")
    rights_blocked = any(a.get("rights_status") != "APPROVED" for a in assets)
    qa_blocked = any(value != "PASS" for value in qa_states.values())
    human = payload.get("human_approval") or {}
    human_approved = isinstance(human, dict) and human.get("status") == "APPROVED_FOR_HANDOFF"
    source_rows = payload.get("source_ledger") or []
    source_ids = {row.get("source_id") for row in source_rows if isinstance(row, dict) and row.get("source_id")}
    scenes = payload["script"]["scenes"]
    if any(not isinstance(scene, dict) for scene in scenes):
        raise HandoffError("each script scene must be an object")
    referenced = {sid for scene in scenes for sid in (scene.get("source_ids") or [])}
    unknown_source_ids = sorted(referenced - source_ids) if source_ids else sorted(referenced)
    if unknown_source_ids:
        raise HandoffError("scene source_ids not present in source_ledger: " + ", ".join(unknown_source_ids))

    title_candidates = payload["metadata"].get("title_candidates") or []
    topic = _text(payload.get("topic"), "topic", required=True)
    title = title_candidates[0] if len(title_candidates) == 1 else ""
    if not title:
        title = topic
    fmt = _text(payload.get("format"), "format")
    duration = payload.get("target_duration_seconds")
    if duration:
        fmt = (fmt + " / " if fmt else "") + f"目標尺 {duration} 秒"
    audience = _text(payload.get("audience"), "audience")
    angle = _text(payload.get("angle"), "angle")
    outline = "\n".join(x for x in [f"テーマ：{topic}", f"対象：{audience}" if audience else "", f"切り口：{angle}" if angle else "", f"Content ID：{payload['content_id']} / v{payload.get('version', 1)}"] if x)
    scene_lines = []
    narration_lines = []
    caption_lines = []
    for scene in scenes:
        sid = _text(scene.get("scene_id"), "scene_id") or "(ID未設定)"
        start, end = scene.get("start_seconds"), scene.get("end_seconds")
        timing = f"{start if start is not None else '?'}–{end if end is not None else '?'}秒"
        visual = _text(scene.get("visual_direction"), "visual_direction")
        overlay = _text(scene.get("on_screen_text"), "on_screen_text")
        narration = _text(scene.get("narration"), "narration")
        refs = ", ".join(scene.get("source_ids") or [])
        scene_lines.append(f"[{sid} / {timing}]\n映像：{visual}\n画面文字：{overlay}\n出典ID：{refs}")
        if narration:
            narration_lines.append(f"[{sid}] {narration}")
        if overlay:
            caption_lines.append(f"[{sid} / {timing}] {overlay}")

    asset_lines = []
    for asset in assets:
        asset_lines.append(" | ".join(str(asset.get(k) or "未記載") for k in ("asset_id", "description", "source_url", "license", "credit", "rights_status")))
    qa_lines = [f"{key}: {qa_states[key]}" for key in QA_KEYS]
    qa_lines.extend(str(note) for note in qa.get("notes", []) if isinstance(note, str))
    qa_lines.append(f"Human approval: {human.get('status', 'PENDING') if isinstance(human, dict) else 'PENDING'}")

    blocked = payload["status"] == "HOLD" or rights_blocked or qa_blocked or not human_approved
    native_status = "draft" if blocked else "approved_for_handoff"
    if payload["status"] in {"PRODUCTION_COMPLETE", "PUBLISHED"}:
        native_status = "draft"
        blocked = True
        qa_lines.append("YouTube production/publication status is not mapped; manual evidence review required.")

    metadata = {
        "content_id": payload["content_id"],
        "version": payload.get("version", 1),
        "title_candidates": title_candidates,
        "description": payload["metadata"].get("description", ""),
        "tags": payload["metadata"].get("tags", []),
        "thumbnail_brief": payload.get("thumbnail_brief", []),
        "shorts_derivatives": payload.get("shorts_derivatives", []),
        "analytics_plan": payload.get("analytics_plan", {"status": "NOT_COLLECTED", "metrics": []}),
        "research_case_id": case_id,
        "strategy_id": strategy_id,
        "source_ids": sorted(source_ids),
    }
    return {
        "adapter_version": "1.0.0",
        "target": "Mystery Lab AI Research Intelligence handoff form",
        "case_id": case_id,
        "strategy_id": strategy_id,
        "fields": {
            "title": title, "format": fmt,
            "hook": _text(payload["script"].get("hook"), "script.hook"),
            "outline": outline, "scenes": "\n\n".join(scene_lines),
            "assets": "\n".join(asset_lines), "narration": "\n".join(narration_lines),
            "captions": "\n".join(caption_lines),
            "cta": _text(payload["metadata"].get("cta"), "metadata.cta"),
            "metadata": json.dumps(metadata, ensure_ascii=False, indent=2),
            "qa": "\n".join(qa_lines), "status": native_status,
        },
        "gate": {
            "status": "HOLD" if blocked else "APPROVED_FOR_HANDOFF",
            "rights_blocked": rights_blocked, "qa_blocked": qa_blocked,
            "human_approved": human_approved, "native_status_is_not_publication": True,
        },
        "manual_steps": [
            "既存のResearch CaseとStrategyを開き、case_id / strategy_idが一致することを確認する。",
            "fieldsの値をResearch Intelligenceの制作引き渡しフォームへ転記する。IDはResearch側で既存値を選択し、新規生成しない。",
            "Research側で保存後、Creator連携JSONを出力する。",
            "Creator IntelligenceでResearch連携JSONを追加し、重複・既存ライブラリ保護の結果を確認する。",
        ],
        "warnings": [
            "このファイルはフォーム入力用の下書きであり、Creator連携JSONではない。",
            "ブラウザ保存・Research/Creatorへの書込み・投稿・公開は行わない。",
            "人間承認・権利確認・全QAが未完了ならHOLDのままにする。",
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--case-id", required=True)
    parser.add_argument("--strategy-id", required=True)
    args = parser.parse_args()
    try:
        payload = json.loads(args.input.read_text(encoding="utf-8"))
        result = prepare(payload, case_id=args.case_id, strategy_id=args.strategy_id)
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    except (OSError, json.JSONDecodeError, HandoffError) as exc:
        parser.error(str(exc))
    print(f"Prepared {args.output} (gate={result['gate']['status']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
