# YouTube MASTER → Mystery Lab AI native handoff

## Supported route

YouTube MASTER output is not a Creator import file. The supported route reuses the existing Research Intelligence and Creator Intelligence contract:

1. Select an existing Research Case and Strategy. Do not create replacement IDs.
2. Prepare a form-entry draft with `scripts/prepare_research_handoff.py`.
3. Manually enter the mapped fields into the existing Research Intelligence handoff form and save there.
4. Export `Creator連携JSON` from the saved Research record.
5. In Creator Intelligence, use `Research連携JSONを追加` and verify additive import results.

The Creator importer remains responsible for validating its native envelope, duplicate handoff IDs, and conflicts. Existing Creator library data must not be replaced.

## Offline adapter

```bash
python scripts/prepare_research_handoff.py youtube-handoff.json research-form-draft.json \
  --case-id 'EXISTING-RESEARCH-CASE-ID' \
  --strategy-id 'EXISTING-STRATEGY-ID'
```

The adapter maps title, format, hook, outline, scenes, assets, narration, captions, CTA, metadata, QA and status. It preserves supplied Case/Strategy IDs, rejects scene source IDs absent from the YouTube source ledger, and never generates Research identifiers.

## Fail-closed gates

- Every QA item must be `PASS`.
- Every asset must have `rights_status=APPROVED`.
- YouTube status must not be `HOLD`.
- Explicit human approval must be `APPROVED_FOR_HANDOFF`.
- `PRODUCTION_COMPLETE` and `PUBLISHED` are never converted into native Research completion or publication states.

If any gate is not satisfied, the generated form draft remains `draft` and gate `HOLD`.

## Boundaries

This adapter is offline. It does not call APIs, write browser storage, save Research records, export Creator JSON, upload, publish, or authenticate. The final iPhone Safari runtime/import acceptance remains a separate last-stage gate.

## Verification

Package v1.1.0 offline suite: 13 PASS / 0 FAIL. This covers the adapter and scheduler package tests only; it does not claim full Mystery Lab repository regression or live browser acceptance.
