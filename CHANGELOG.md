# Changelog

All notable changes to XC-MCP are documented here. This project adheres to
[Semantic Versioning](https://semver.org/).

## [5.3.0]

### Added

- `battery` reports the host Mac's charge. Build and test calls, including
  `workflow-build-and-run` and `workflow-fresh-install`, append one notice when charge is below 50%.

## [5.2.0]

### Fixed

- `workflow-build-and-run` and `workflow-fresh-install` now work for an iOS app whose base SDK
  is `iphoneos`. Four faults, each enough to fail the workflow:
  - the simulator was chosen after the build, and without regard to the scheme's deployment
    target, so a build could target a simulator too old to run the app;
  - the suggestion was read from a field `simctl-suggest` never returns, so auto-selection
    always failed;
  - `simctl-boot` was called with `udid` instead of `deviceId`;
  - the `.app` was looked up without a destination, which reports the device build directory
    (`Debug-iphoneos`) and not the simulator one.
- `xcodebuild-build` no longer defaults to a simulator below the scheme's deployment target,
  and its `autoInstall` installs to the simulator it built for.

### Added

- `simctl-suggest` accepts `minimumOSVersion` and suggests only iOS simulators at or above it.

## [5.1.0]

### Added

- Bundled `simctl-duo` hinge, orientation and state controls with explicit target selection
  and observed readback; no separately installed fold CLI. Private APIs are experimental,
  and rapid orientation changes can time out.
- Explicit display selection in `screenshot` and `simctl-io`, suppressing unverified
  coordinate metadata for selected displays.

### Changed

- Consolidate npm publication into `publish.yml`; release tags must match the checked-in
  package and lockfile versions. Publishing a GitHub release triggers publication.

## [5.0.0]

Simulator-skill capability updates, including navigation, diagnostics, and batch device management.
See [the parity audit](docs/simulator-skill-parity.md) for mappings and live-validation limits.

### Breaking changes

- `simctl-erase`, `simctl-delete`, `simctl-uninstall`, and `idb-uninstall` require
  `confirm: true` before deleting data. Existing callers must provide explicit consent.
  `workflow-fresh-install` retains its explicit `eraseSimulator: true` opt-in.

### Added

- Semantic accessibility presses and verified field replacement through `idb-semantic-action`.
- Notification listing/clearing and confirmed photo-library clearing through `idb-library`.
- Keyboard modifiers and field clearing; pinch, long press, multiple taps, drag, rotation and shake.
- Opt-in deep accessibility reads, verified contrast control, and parallel-testing configuration.

- Composite app-state diagnostic bundles with screenshots, accessibility trees, logs, and device metadata.
- Batch boot/shutdown/erase/delete filters, multi-file media import, and container export.
- Exact/type/identifier/index navigation, labelled-leaf coverage hints, scrolling and pull-to-refresh.
- Raw hang capture with gzip, bounded stream retries, and aggregate storage pruning.
- Reference-compatible visual-diff noise cutoff and side-by-side artifacts.

### Fixed

- Keyboard names now resolve to HID codes and sequences send individual events.
- Runner failures and zero-test executions no longer report or cache successful test runs.
- Malformed companion identifiers no longer generate stale-device warnings.
- Field read-back verifies the selected field rather than another field sharing its value.
- Explicit device IDs cannot be combined with batch selectors that broaden the target set.
- Simulator scoring uses runtime metadata and supports newer iPhone generations.
- Accessibility audits report all matching rules in the highest applicable severity tier.

## [4.2.0]

Tested against a real app. Driving Grapla end-to-end on an Xcode 27 simulator found that the
accessibility-first path — the workflow this server exists to promote — had never worked against
real idb output, while a 1,456-test suite stayed green. This release fixes that, adds crash
reporting so an agent can tell a no-op tap from a crashed app, and removes configuration that never
did anything. 71 → 77 tools.

### Fixed

- **`accessibility-quality-check` rated every screen `minimal`.** `idb ui describe-all` returns one
  line holding a JSON array; a line-by-line NDJSON parser counted the whole array as one element.
  The tool meant to steer agents away from screenshots always recommended them.
- **`idb-ui-find-element` never matched anything.** It read `label`/`identifier`; idb emits
  `AXLabel`/`AXUniqueId`.
- **`idb-ui-find-element` threw once matching worked** — it kept a string-only frame parser while
  idb supplies `frame` as an object. Consolidated into `src/utils/ax-frame.ts`.
- **Off-screen taps passed validation and silently vanished.** Screen dimensions were stored in
  pixels (1206×2622) while every UI tool works in points (402×874), making bounds checks ~3× too
  permissive. Now uses idb's `width_points`/`height_points`.
- **`workflow-build-and-run` ignored `simulatorUdid` when building**, and the smart-destination
  fallback could select a watchOS device as an `iOS Simulator` destination.
- Startup banner reported `v4.0.0`; the version is now read from `package.json`.
- Runtime guidance and `rtfm` docs no longer direct agents to the removed v2/v3 routers.
- `rtfm` now resolves `idb-doctor`, and no longer advertises the unregistered
  `list-cached-responses`.

### Added

- **Crash reporting:** `idb-crash-list` (bundle/time filters, `outputSchema`), `idb-crash-show`
  (summary of exception, signal and faulting frames, full report behind a resource link) and
  `idb-crash-delete` (destructive).
- **Element visibility:** `idb-ui-find-element` and `idb-ui-describe` report `visible` per element,
  with an `offscreenReason` naming the scroll gesture needed. Frames are in scrolled-content space,
  so a coordinate is not necessarily tappable.
- **Test isolation:** `idb-simulate-memory-warning` and `idb-clear-keychain` (destructive).
- **`idb-xctest-list`** — lists installed test bundles or the tests within one.
- Codex CLI setup instructions.

### Removed

- **The `defer_loading` flag and `XC_MCP_DEFER_LOADING` env var.** `defer_loading` is a Messages
  API field that an MCP server cannot set, and the MCP SDK drops unknown `registerTool` keys, so it
  never reached a client. Tool deferral is client-side. Setting the env var is now simply ignored —
  nothing that worked before stops working.

### Changed

- **TypeScript 6.0** with `moduleResolution: "nodenext"`, and **ESLint 10**. Wrapped errors now
  preserve their `cause`.
- Test fixtures rebuilt from captured idb output; reintroducing the `AXLabel` bug now fails ten
  tests.
- README and CLAUDE.md rewritten from scratch, including a history of how context cost shaped the
  tool design.

## [4.1.0]

Xcode 27 readiness. idb-companion older than 1.5.1 cannot drive simulator UI on Xcode 27,
and it fails silently — the companion starts, the accessibility tree reads correctly, and
every `idb ui` write reports success while the events are dropped. For an agent that means
green results and a frozen app. This release detects that, refuses to pretend, and explains
the fix.

### Added

- **`idb-doctor` tool** — reports the idb environment with remediation: CLI and companion
  presence, companion version against the 1.5.1 floor, the Xcode framework layout, and
  stale companion registrations in `/tmp/idb/state`.
- **HID write preflight** — `idb-ui-tap`, `idb-ui-gesture` and `idb-ui-input` now check the
  environment and fail with an actionable error instead of reporting a success that never
  reached the simulator. Deliberately conservative: a version that cannot be determined
  (installed outside Homebrew) is treated as unknown rather than old, probes fall back to
  permissive if they throw, and reads are never blocked.
- `src/utils/idb-environment.ts`, the shared detection used by both.

### Fixed

- **`simctl-boot` with `openGui` could not open a simulator on Xcode 27.** It ran
  `open -a Simulator`, but Xcode 27 has no `Simulator.app` — `DeviceHub.app` replaced it.
  The call sits in a non-fatal try/catch, so this failed silently and the option simply did
  nothing. It now prefers DeviceHub and falls back for Xcode 26 and earlier.
- **Two wrong commands were being handed to users mid-failure** in `idb-connect` error
  guidance: `brew reinstall idb-companion` (the formula was removed from Homebrew core and
  now lives in Meta's `facebook/fb` tap) and `brew services start idb-companion` (that
  formula defines no service, so it never worked).

### Documentation

- README prerequisites now list idb, which was absent entirely despite every `idb-*` tool
  requiring it, with the `facebook/fb` tap install for both the companion and the CLI.
- New "Xcode 27 and idb" section covering the silent-tap failure, the missing
  `Simulator.app`, and recovering from a stale companion with `idb disconnect <udid>`.

### Tests

- 1456 tests pass. `idb-doctor` is fully covered, and `idb-ui-tap`, `idb-ui-gesture` and
  `idb-ui-input` gain their first tests.

## [4.0.1]

Maintenance release — development-dependency bumps only. No runtime changes; the shipped
artifact (`dist/`) is identical to 4.0.0.

### Changed

- Bumped dev/type dependencies to latest (consolidates Dependabot #129–#133): `@types/node`
  24 → 25 (moved to `devDependencies`), `@typescript-eslint/*` 8.48 → 8.61, `jest` 30.2 →
  30.4, `ts-jest` 29.4.5 → 29.4.11, `prettier` 3.6 → 3.8, `eslint-plugin-prettier` 5.5.4 →
  5.5.6, `lint-staged` 16 → 17.
- Held back `typescript` 6 and `eslint` 10 — both require config migrations
  (`moduleResolution=node10` deprecation; unbundled `@eslint/js` peer dep), tracked as
  separate follow-ups.

## [4.0.0]

A major release that modernizes the MCP layer to the current spec and reaches feature
parity with the sibling `ios-simulator-skill`. **Breaking** — the v2/v3 operation-enum
routers are removed in favor of discrete tools. Tool count: 30 → 70.

### Breaking changes

- **Operation-enum routers removed.** `simctl-device`, `simctl-app`, `idb-app`, `cache`,
  and `persistence` no longer exist as tools. Call the discrete tool directly, e.g.
  `simctl-device({operation:"boot"})` → `simctl-boot(...)`, `cache({operation:"clear"})` →
  `cache-clear(...)`. Operation-specific parameters are unchanged. See the Migration Guide
  in CLAUDE.md. (`rtfm` still fuzzy-matches the old names.)

### MCP spec modernization

- Upgraded `@modelcontextprotocol/sdk` to `^1.29` (from `^1.17`); pinned `zod@^4`. Fixed the
  Zod v4 `z.record()` breaking change that crashed `tools/list` on SDK ≥1.28.
- **Tool annotations**: every tool now declares `title` + `readOnlyHint`/`destructiveHint`/
  `idempotentHint`/`openWorldHint`.
- **Structured output**: `outputSchema` + validated `structuredContent` on `xcodebuild-build`,
  `xcodebuild-test`, `accessibility-audit`, `localization-audit`, `xcode-model-inspect`,
  `visual-diff`.
- **Resources**: new `resources` capability exposing cached output at
  `xcmcp://response/{cacheId}`; `xcodebuild-build`/`-test`, `simctl-list`, and
  `idb-ui-describe` emit `resource_link` blocks (opaque cache IDs retained for older clients).
- **`tools.listChanged`** capability declared for deferred/dynamic tool loading.

### New tools (feature parity with ios-simulator-skill)

- `simctl-appearance` — theme (light/dark), Dynamic Type (XS–AX5), locale/region with RTL.
- `simctl-location` — fixed coords, city presets, GPX scenarios, animated waypoint routes.
- `simctl-container` — app sandbox inspection (ls / cat / userdefaults / coredata-path).
- `accessibility-audit` — WCAG-tiered audit of the live accessibility tree (includes a
  working small-touch-target rule).
- `localization-audit` — `.xcstrings`/`.strings`/`.stringsdict` gaps, placeholder mismatches,
  and optional Swift source key cross-reference.
- `xcode-model-inspect` — Core Data `.xcdatamodeld` + SwiftData `@Model` inspection.
- `visual-diff` — PNG pixel comparison (pngjs + pixelmatch) with diff image + report.
- **HangBuster**: `hang-start` / `hang-stop` / `hang-get-details` / `hang-list` — main-thread
  hang capture with a clustering pipeline and L0/L1/L2 progressive disclosure.
- `test-record-step` / `test-record-report` — capture test steps (screenshot + a11y tree) and
  generate a markdown report.

### Enhanced

- `simctl-stream-logs` — severity classification + filter, deduplication, and a statistics
  summary.

### Fixed / cleanup

- Re-registered 10 implemented-but-unregistered tools that were dropped during the v2/v3
  consolidation (`simctl-privacy`, `simctl-status-bar`, `simctl-pbcopy`, `simctl-addmedia`,
  `simctl-suggest`, `simctl-stream-logs`, `xcodebuild-showsdks`, `xcodebuild-inspect-scheme`,
  `xcodebuild-validate-capabilities`, `workflow-build-and-run`).
- Reconciled the documentation registry; `rtfm` now resolves every registered tool.
- Removed dead router implementation files.

### Deferred (tracked follow-ups)

- HangBuster extras: atos symbolication, raw-capture NDJSON, cross-session diff,
  auto-sample/spindump.
- `structuredContent` for `simctl-list`, `xcodebuild-version`, `xcodebuild-list`.
