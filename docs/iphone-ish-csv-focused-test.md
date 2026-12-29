# iPhone local focused test — PR #65 CSV import

This is a free, local test route. It does not use GitHub Actions, Render, production data, or paid services.

## Requirements

- iPhone with the free iSH Shell app installed.
- Network access from iSH to GitHub for the initial clone.
- Alpine packages `git` and `nodejs`.

## Run against the exact PR source

Open iSH and run:

```sh
apk update
apk add git nodejs
git clone --depth 1 --branch feat/local-first-oss-adoption-20261229 https://github.com/tomatoto1977-hue/mystery-lab-ai.git
cd mystery-lab-ai
git fetch --depth 1 origin 3e8cb6d7f0a63e496bad4ee5a05e89745d8f99ff
git checkout --detach 3e8cb6d7f0a63e496bad4ee5a05e89745d8f99ff
node --version
node --test tests/csv-import.test.mjs
```

The expected test file is dependency-light and imports the repository's local CSV wrapper and vendored Papa Parse; it should not require npm install. Do not run `npm install`, use a CDN, or point this test at production data.

## Record the result

Capture the complete terminal output and record:
- exact checked-out commit SHA (`git rev-parse HEAD`);
- Node version (`node --version`);
- test totals: tests, pass, fail, skipped;
- any error text.

A successful focused run proves only the CSV parser unit tests at that SHA. It does not prove Safari UI acceptance, IndexedDB persistence/rollback, JSON restore, offline Service Worker behavior, the five-domain business E2E, CSP/security, or release readiness.

If `apk add nodejs` is unavailable on the installed iSH Alpine repository, stop and report the package error; do not substitute a paid service or GitHub Actions.
