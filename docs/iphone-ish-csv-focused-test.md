# iPhone local focused test — PR #65 CSV import

This is a free, local test route. It does not use GitHub Actions, Render, production data, or paid services.

## Requirements

- iPhone with the free iSH Shell app installed.
- Network access from iSH to GitHub for the initial clone/fetch.
- Alpine packages `git` and `nodejs`.

## Run against the current exact PR head

Open iSH and run:

```sh
apk update
apk add git nodejs
git clone --depth 1 --branch feat/local-first-oss-adoption-20261229 https://github.com/tomatoto1977-hue/mystery-lab-ai.git
cd mystery-lab-ai
git fetch origin pull/65/head
git checkout --detach FETCH_HEAD
git rev-parse HEAD
node --version
node --test tests/csv-import.test.mjs
```

The pull-request ref resolves to the current PR #65 head at fetch time. Record the SHA printed by `git rev-parse HEAD`; do not substitute an older SHA copied from this document. The test file imports the repository's local CSV wrapper and vendored Papa Parse; it should not require npm install. Do not run `npm install`, use a CDN, or point this test at production data.

## Record the result

Capture the complete terminal output and record:
- exact checked-out commit SHA (`git rev-parse HEAD`);
- Node version (`node --version`);
- test totals: tests, pass, fail, skipped;
- any error text.

A successful focused run proves only the CSV parser unit tests at that SHA. It does not prove Safari UI acceptance, IndexedDB persistence/rollback, JSON restore, offline Service Worker behavior, the five-domain business E2E, CSP/security, or release readiness.

If `apk add nodejs` is unavailable on the installed iSH Alpine repository, stop and report the package error; do not substitute a paid service or GitHub Actions.
