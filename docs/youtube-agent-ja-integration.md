# Japanese YouTube Agent integration

Date: 2026-12-31  
Source package: user-supplied youtube-agent-ja.zip (SKILL.md and scripts/schedule.py)

## Integration decision

Adopt the useful workflow as an operator-facing specialist layer, not as a second research/creator application. The upstream ZIP is retained as source evidence in the conversation; the repository contains an adapted implementation and a provenance note, not a binary copy of the archive.

## Mapping to existing product domains

| YouTube specialist | Existing Mystery Lab AI domain | Integration boundary |
|---|---|---|
| Research / demand and format analysis | Research Intelligence | Reuse cases, sources, claims, and evidence ledger; no duplicate research database |
| Hook, title, thumbnail | Marketing Intelligence | Produce original creative variants and evidence-linked claims |
| Script and editorial planning | Strategy & Planning | Create a versioned content brief and editorial plan |
| Editing brief and Shorts derivatives | Production Handoff | Export requirements and handoff metadata; rendering/editing remain external |
| Schedule | Strategy & Planning | Local .ics draft only; no remote calendar write |
| Comment drafts and performance improvement | Performance & Learning | Draft-only replies; ingest owner-provided metrics and return learning to next research cycle |

## Eleven roles

The adapted operator skill is in agents/youtube-agent-ja/SKILL.md. It preserves the package's 11-role sequence and Japanese natural-language commands, while explicitly mapping each output to existing domains and adding source, uncertainty, human-approval, and handoff rules.

## Schedule utility

scripts/youtube_schedule.py replaces the package's minimal scheduler with a standard-library-only implementation:
- interprets input in Asia/Tokyo;
- emits UTC iCalendar timestamps;
- escapes RFC 5545 text and folds lines by UTF-8 octet length;
- validates date/time and non-empty titles;
- writes a local .ics draft only.

It does not create remote calendar events, access YouTube, upload, or publish.

## iPhone-first use

The skill is an operating specification for the agent, not a standalone iOS app. The schedule utility requires a Python runtime; iPhone Safari alone does not run this script. On iPhone, use the schedule table as the primary no-install workflow, or run the script only in an already available Python environment. Do not install paid tooling for it.

## Verification

Run:
python -m unittest tests.test_youtube_schedule -v

This focused test covers Japan-time conversion, weekly spacing, text escaping, UTF-8 line folding, and invalid inputs. It does not verify calendar-app import on iOS or any YouTube publishing integration.

## Explicitly out of scope

- YouTube API, scraping, login, credentials, uploads, publishing, auto-commenting.
- Video/image/audio generation, editing, rendering, and monetization automation.
- New databases, cloud sync, paid services, scheduled automations, or production deployment.
- Claiming real analytics from synthetic/demo metrics.
