# iPhone local focused test — PR #65 CSV import

This is a free, local test route. It does not use GitHub Actions, Render, production data, or paid services.

## Requirements

- iPhone with the free iSH Shell app installed.
- Network access from iSH to GitHub for the initial clone/fetch.
- Alpine packages `git` and `nodejs`.
- Node.js **18 or newer** for the built-in `node --test` runner. Check the installed version before running the test.

## Run against the current exact PR head

Open iSH and run:

```sh
apk update
apk add git nodejs
node --version
git clone --depth 1 --branch feat/local-first-oss-adoption-20261229 https://github.com/tomatoto1977-hue/mystery-lab-ai.git
cd mystery-lab-ai
git fetch origin pull/65/head
git checkout --detach FETCH_HEAD
git rev-parse HEAD
node --version
node --test tests/csv-import.test.mjs
```

The pull-request ref resolves to the current PR #65 head at fetch time. Record the SHA printed by `git rev-parse HEAD`; do not substitute an older SHA copied from this document.

**Compatibility gate:** if `node --version` reports a version below 18, stop before running the test and record the exact version. Do not try to upgrade or replace iSH's Alpine repositories, use an untrusted binary, or modify the device environment to force compatibility. iSH emulates a 32-bit x86 Linux userspace, and package availability/runtime compatibility varies by build. A package installing successfully does not prove the Node runtime or test runner works.

The test file imports the repository's local CSV wrapper and vendored Papa Parse; it should not require npm install. Do not run `npm install`, use a CDN, or point this test at production data.

## Record the result

Capture the complete terminal output and record:
- exact checked-out commit SHA (`git rev-parse HEAD`);
- Node version (`node --version`);
- test totals: tests, pass, fail, skipped;
- any package, runtime, or test error text.

A successful focused run proves only the CSV parser unit tests at that SHA. It does not prove Safari UI acceptance, IndexedDB persistence/rollback, JSON restore, offline Service Worker behavior, the five-domain business E2E, CSP/security, or release readiness.

If `apk add nodejs` is unavailable, Node is below 18, or the runtime exits with an emulator/system-call error, stop and report the exact output. Do not substitute a paid service or GitHub Actions.

## Compatibility references

- iSH project and its x86 emulation model: https://github.com/ish-app/ish/
- iSH official site: https://ish.app/
- Practical compatibility report (2026-12-02): https://jonathansblog.co.uk/python-and-node-in-ish-on-iphone


## Runtime availability note — 2026-12-30

Do not assume that `apk add nodejs` on every iSH installation provides Node.js 18 or newer.

- The iSH project describes its environment as user-mode x86 emulation with Linux syscall translation: https://github.com/ish-app/ish
- A current compatibility report dated 2026-12-02 describes the App Store build as Alpine 3.14 with older Node packages; it reports Node 18 working only in a separately tested Alpine 3.18 environment, while newer Node 20/22 combinations encountered runtime failures. This is a third-party report, not a guarantee for this device: https://jonathansblog.co.uk/python-and-node-in-ish-on-iphone
- The a-Shell issue tracker records Node/npm becoming available on TestFlight on 2026-10-21; that is a different app/build path and does not establish compatibility in the user's installed iSH: https://github.com/holzschu/a-shell/issues/1011

Therefore the first action remains read-only: run `node --version` and record the exact output. Do not change repositories, install alternate root filesystems, use TestFlight, or modify the device environment as part of this test without a separate user decision. If the installed iSH cannot provide a compatible Node 18+ runtime safely, use a separately approved free test runner; do not mark the test passed or silently switch platforms.
