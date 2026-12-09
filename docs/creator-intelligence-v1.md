# Creator Intelligence v1.0 — MVP

## Purpose
A research workflow for identifying high-performing YouTube channels, recording public monthly-view evidence, abstracting repeatable editing principles, and converting those principles into original video-generation prompts for a separate production tool.

## Workflow
1. Discover candidate channels through public YouTube search and public analytics sources.
2. Record channel name, canonical URL, niche, language, format, monthly views, exact observation period, source URL, retrieval date, and metric type.
3. Apply the 30,000,000 monthly-view threshold only to the stated month and metric. Keep third-party estimates separate from creator-provided YouTube Analytics. Do not substitute lifetime views, subscribers, or a single viral video's views.
4. Select representative videos and record observed hook function, story structure, cut rhythm, visual language, caption behavior, audio, transitions, retention devices, and ending.
5. Abstract principles that can transfer across topics. Do not reproduce a creator's script, signature phrasing, branded characters, logo, footage, music, thumbnail, or distinctive expression.
6. Generate an original production prompt with topic, audience, platform, duration, hook, scene timing, visuals, narration, captions, sound design, editing timeline, CTA, verification, and rights checks.
7. Human review and manually pass the brief to a separately approved video generation/editing environment. No automatic generation, upload, or posting.

## Metric evidence rules
- Required: numeric monthly views, precise period, source, checked date.
- Label values as third-party estimate, publicly reported figure, creator-provided analytics, or unknown.
- A channel qualifies as confirmed 30M+ only if creator-provided YouTube Analytics supports the same monthly period. Other values may be tagged as 30M+ estimated candidates but never silently promoted to confirmed.
- Preserve source URLs and retrieval dates; note that third-party estimates may differ from actual analytics.

## MVP boundaries
- iPhone-first static HTML; no server, paid API, API key, scraper, or external account login.
- Discovery starts with links to public search surfaces and manual evidence capture. No promise of automatic exhaustive discovery.
- LocalStorage only; export JSON backups regularly. CSV export is for channel metrics.
- Prompts are copied or downloaded by the user; no direct send to external AI/video generators.
- Browser storage is not cloud sync. Do not put secrets or personal information in this workspace.

## Acceptance
- Create/edit/delete a channel and its observed monthly metric.
- Separate estimated candidates from creator-analytics confirmed threshold results.
- Create/edit/delete editing recipes linked to existing channels.
- Generate a prompt from a selected recipe and new topic.
- Export/import JSON with schema and relationship validation; export CSV with formula-injection neutralization.
- Verify JavaScript syntax and duplicate HTML IDs. iPhone Safari storage/recovery remains a separate human acceptance test.
