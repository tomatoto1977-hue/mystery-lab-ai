import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from prepare_research_handoff import HandoffError, prepare


def sample():
    return {
        "content_id": "YT-2027-001", "version": 1, "status": "READY_FOR_REVIEW",
        "audience": "初めて学ぶ視聴者", "topic": "検証用テーマ", "angle": "根拠を比較する",
        "format": "long-form 16:9", "target_duration_seconds": 600,
        "source_ledger": [{"source_id": "SRC-1", "url": "https://example.com", "checked_at": "2027-01-02", "source_type": "PRIMARY", "confidence": "HIGH"}],
        "script": {"version": 1, "hook": "冒頭フック", "scenes": [{"scene_id": "S1", "start_seconds": 0, "end_seconds": 20, "narration": "ナレーション", "visual_direction": "映像", "on_screen_text": "字幕", "source_ids": ["SRC-1"]}]},
        "metadata": {"title_candidates": ["検証タイトル"], "description": "説明", "tags": ["test"], "cta": "CTA"},
        "asset_requirements": [{"asset_id": "A1", "description": "自作素材", "rights_status": "APPROVED"}],
        "qa": {key: "PASS" for key in ("factual_accuracy", "rights", "originality", "audio", "captions", "visual", "accessibility")},
        "analytics_plan": {"status": "NOT_COLLECTED", "metrics": []},
        "human_approval": {"required": True, "status": "PENDING"},
    }


class ResearchHandoffTests(unittest.TestCase):
    def test_maps_fields_and_preserves_existing_ids(self):
        result = prepare(sample(), case_id="CASE-EXISTING", strategy_id="STRATEGY-EXISTING")
        self.assertEqual(result["case_id"], "CASE-EXISTING")
        self.assertEqual(result["strategy_id"], "STRATEGY-EXISTING")
        self.assertEqual(result["fields"]["title"], "検証タイトル")
        self.assertIn("SRC-1", result["fields"]["scenes"])
        self.assertEqual(result["fields"]["status"], "draft")
        self.assertEqual(result["gate"]["status"], "HOLD")

    def test_approved_handoff_requires_human_approval_and_all_gates(self):
        payload = sample()
        payload["human_approval"]["status"] = "APPROVED_FOR_HANDOFF"
        result = prepare(payload, case_id="CASE-1", strategy_id="STRATEGY-1")
        self.assertEqual(result["fields"]["status"], "approved_for_handoff")
        self.assertEqual(result["gate"]["status"], "APPROVED_FOR_HANDOFF")

    def test_unknown_scene_source_is_rejected(self):
        payload = sample()
        payload["script"]["scenes"][0]["source_ids"] = ["MISSING"]
        with self.assertRaisesRegex(HandoffError, "not present"):
            prepare(payload, case_id="CASE-1", strategy_id="STRATEGY-1")

    def test_unapproved_asset_keeps_hold(self):
        payload = sample()
        payload["human_approval"]["status"] = "APPROVED_FOR_HANDOFF"
        payload["asset_requirements"][0]["rights_status"] = "PENDING_REVIEW"
        result = prepare(payload, case_id="CASE-1", strategy_id="STRATEGY-1")
        self.assertEqual(result["fields"]["status"], "draft")
        self.assertTrue(result["gate"]["rights_blocked"])

    def test_not_run_qa_keeps_hold(self):
        payload = sample()
        payload["human_approval"]["status"] = "APPROVED_FOR_HANDOFF"
        payload["qa"]["audio"] = "NOT_RUN"
        result = prepare(payload, case_id="CASE-1", strategy_id="STRATEGY-1")
        self.assertEqual(result["fields"]["status"], "draft")
        self.assertTrue(result["gate"]["qa_blocked"])

    def test_existing_ids_are_required(self):
        with self.assertRaisesRegex(HandoffError, "existing Research"):
            prepare(sample(), case_id="", strategy_id="STRATEGY-1")

    def test_published_status_is_never_mapped_to_native_handed_off(self):
        payload = sample()
        payload["status"] = "PUBLISHED"
        payload["human_approval"]["status"] = "APPROVED_FOR_HANDOFF"
        result = prepare(payload, case_id="CASE-1", strategy_id="STRATEGY-1")
        self.assertEqual(result["fields"]["status"], "draft")
        self.assertEqual(result["gate"]["status"], "HOLD")


if __name__ == "__main__":
    unittest.main()
