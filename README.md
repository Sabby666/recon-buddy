# Recon Buddy

**On-demand technology profiling for Chrome and Chromium.** Check the evidence behind a match, compare it with an earlier visit and copy a report. The core extension runs locally without an account, API key, backend or build step.

[Install](#installation) · [Privacy](#permissions-and-privacy) · [AI setup](#optional-ai) · [Contribute](#development) · [MIT](LICENSE)

![UI illustration showing local evidence, a snapshot comparison and an optional request preview](docs/images/overview.svg)

*UI illustration with sample data. This is a diagram of the workflow.*

## Imported fingerprints

Filter matched technologies by name, category or group. Reports keep all findings. The assistant accepts up to 50 explicitly selected findings per preview.

| Source | Conversion | Active imported coverage |
| --- | --- | --- |
| 27 files, 7,728 records, 15,909 conditions | 9,202 converted, 6,707 skipped | 9,032 individual clues, 162 shared clues, 8 disabled clues |

The [migration ledger](docs/fingerprint-ledger.md) lists every data commit, file and count. The [workflow](docs/fingerprint-import.md) covers the 17 groups, 109 categories, source hashes, licensing, tests and incremental updates. The owner authorized integration of their original data. The source directory had no separate license notice. Confirm redistribution terms before publishing.

Open **Settings → Technology directory** to browse all 7,728 records by name, group, category or coverage. Expand an entry for its source batch, prerequisites and reasons for excluded conditions. The directory includes records with no usable page clue. Scans show observed matches only.

**Inferred only** shows possible relationships from the 1,413 source links. For example, a WordPress marker may suggest PHP. That association cannot establish the server language, database or version. JSON and Markdown keep suggestions separate from findings. Suggestions never satisfy prerequisites, trigger another suggestion, enter the AI selection or affect snapshots and counts.

The index has candidate paths for 5,326 distinct imported names after aliases and prerequisite checks. This is an upper bound. Searchable records, candidate names and confirmed observations are different counts. The matcher checks parsed resource hosts and paths, generator values, fixed DOM markers and allowlisted JavaScript data properties. It never enumerates window keys. Only presence and explicit numeric versions leave the property check. Shared clues require independent support. Dependencies can restrict a match but never create one.

The extension cannot verify products that require private server information, cookies, DNS, response inspection or probes. It never loads external catalog data, evaluates source regexes or treats a detection as a vulnerability. See the [expanded migration ledger](docs/fingerprint-ledger.md#complete-directory) for every batch.

## Installation

1. Download and extract this repository, or clone it. Use Chrome or Chromium 112+.
2. Open `chrome://extensions`, enable **Developer mode** and choose **Load unpacked**.
3. Select **recon-buddy/**, the folder containing the root `manifest.json`. The smaller **extension/** folder is independently loadable too. Install only one copy.
4. Open an HTTP or HTTPS page you own or have permission to assess. Click the extension icon, then **Scan current tab**.

After updating files, click **Reload** on the extension card. Reloading clears the session key.

## Using the popup

| View | What you can do |
| --- | --- |
| **Findings** | Check the hostname, page title, local scan time and collection status. Expand a technology to see what it does and which markers matched. |
| **Reports** | Copy JSON or Markdown with the hostname, UTC time, partial status, findings, version clues, evidence, confidence and limitations. |
| **Assistant** | Edit and copy a local note, or select findings for an optional AI draft. Copy your note before closing the popup. |
| **Settings** | Configure copy shortcuts and external lookups, manage the session key or clear saved history. |

**Local history** is manual. Choose **Save snapshot** to retain the hostname, timestamp, partial flag and normalized finding names, versions and evidence on this device. The latest 20 snapshots across all hosts are kept in extension local storage. After a later scan choose a previous snapshot of the same hostname in Reports. Compare additions, removals and changes to versions or evidence. Different pages on the same host can have different stacks. A missing match on a partial scan may reflect missing data. **Settings → Clear history** deletes all snapshots.

Page titles appear only in the overview. Snapshots and reports omit titles, raw HTML, full resource URLs, credentials and notes. Copied text can remain in system clipboard history.

## How detection works

The [hand-written catalog](extension/catalog.js) covers 54 technologies across CMSs, site generators, commerce, payments, frameworks, libraries, analytics, CDNs and hosting. It is intentionally smaller than Wappalyzer’s maintained database. High and Medium describe local rule specificity. They are not probabilities. Multiple weak matches do not add up to High. A matching resource can be unused, a global can be spoofed and a CDN can serve just one file.

| Example signal | Reported result |
| --- | --- |
| Generator metadata containing `WordPress 6.5.2` | WordPress with observed version 6.5.2 |
| `[ng-version]=17.1.0` | Angular with observed version 17.1.0 |
| Both `/jquery-3.7.1.min.js` and `/jquery@3.6.0/` | Both numbers marked as conflicting |
| A runtime `jQuery.fn.jquery` value of `3.7.1` and a 3.6.0 script | Both explicit clues are shown as a conflict |
| Leaflet script and CSS loaded from cdnjs at 1.9.4 | One version, two labeled evidence entries |
| A script from `js.stripe.com/v3/` | Stripe.js with no observed release number |
| `/wp-content/` alone | WordPress with “Version not detected.” |

Only dotted numeric versions with two to four components of up to four digits each are retained. JSON findings include `versionEvidence` pairs linking each version to its labeled clue. The popup and Markdown report show the version in the matched fragment. Repeated identical clues collapse. Distinct versions stay visible even when one is more specific. A global name alone has medium confidence. The scanner checks a fixed list of own data properties and skips accessor values. Framework bundles can hide these properties. Script and stylesheet rules use the corresponding elements, while general resource rules also consider images and iframe URLs. Release guesses, cache parameters and arbitrary build hashes are ignored. Evidence refers to page markers and assets. It cannot establish a deployed server version or a vulnerability.

The top document is sampled once, including up to 2,500 resource references, 20 generator tags and 20 Angular markers. Resource hosts and paths over 1,024 characters are skipped. The popup flags sample limits or unavailable global checks. It does not enter iframes, crawl, reload or fetch linked files. Some CDN hints come from exposed navigation Server-Timing metrics. **Security response headers and general server headers are unavailable** in this workflow. Complete means the configured collection steps finished.

## Detection provenance

### ProjectDiscovery review and independent cdnjs rules

[Wappalyzergo](https://github.com/projectdiscovery/wappalyzergo) was reviewed on `main`. The newest commit visible in the available [history](https://github.com/projectdiscovery/wappalyzergo/commits/main/) was [50c00c4a9dbea2a9145097714691d3c5b253177d](https://github.com/projectdiscovery/wappalyzergo/commit/50c00c4a9dbea2a9145097714691d3c5b253177d). Live HEAD could not be independently verified. No files from this revision are bundled.

| Material reviewed | License and use |
| --- | --- |
| [fingerprints.go](https://github.com/projectdiscovery/wappalyzergo/blob/main/fingerprints.go), [patterns.go](https://github.com/projectdiscovery/wappalyzergo/blob/main/patterns.go), [versions.go](https://github.com/projectdiscovery/wappalyzergo/blob/main/versions.go) and [version tests](https://github.com/projectdiscovery/wappalyzergo/blob/main/versions_test.go) | [MIT](https://github.com/projectdiscovery/wappalyzergo/blob/main/LICENSE.md), Copyright (c) 2021 ProjectDiscovery, Inc. Reviewed signal grouping, capture-based version extraction, confidence annotations and version selection. No Go implementation or tests were ported. |
| [fingerprints_data.json](https://github.com/projectdiscovery/wappalyzergo/blob/main/fingerprints_data.json) | The [README](https://github.com/projectdiscovery/wappalyzergo#readme) credits two data sources. The combined file did not establish a separate permissive grant for individual records. No fingerprints, confidence numbers or implications were imported. |
| enthec/webappanalyzer, [sample technology file](https://github.com/enthec/webappanalyzer/blob/main/src/technologies/l.json) | [GPLv3](https://github.com/enthec/webappanalyzer/blob/main/LICENSE). No separate permissive data notice found in the reviewed material. |
| HTTPArchive/wappalyzer, [sample technology file](https://github.com/HTTPArchive/wappalyzer/blob/main/src/technologies/l.json) | [GPLv3](https://github.com/HTTPArchive/wappalyzer/blob/main/LICENSE). No separate permissive data notice found in the reviewed material. |

Recon Buddy remains MIT-licensed. Script sources map to script URLs, generator metadata to generator tags, and DOM and JS clues to fixed selectors and properties. Stylesheet rules check link paths only. There is no raw body or inline code matching, cookie access, general header collection, automated DNS lookup, port scan, implied technology expansion or remote rule update.

The independent `cdnFiles` helper in [catalog.js](extension/catalog.js) accepts literal package and file names. It compiles anchored script or stylesheet rules for `cdnjs.cloudflare.com/ajax/libs/<package>/<version>/<file>`. It rejects malformed entries and accepts no regex input. Only the reviewed path fragment and version are kept as evidence. Mirrors, renamed files, version aliases and prereleases do not match this rule format.

The following public package listings document the filenames used to write these local rules. No library code or upstream fingerprint definitions were included.

- New detections — [Leaflet](https://cdnjs.com/libraries/leaflet), [Quill](https://cdnjs.com/libraries/quill), [Highlight.js](https://cdnjs.com/libraries/highlight.js), [Animate.css](https://cdnjs.com/libraries/animate.css), [Font Awesome](https://cdnjs.com/libraries/font-awesome), [GSAP](https://cdnjs.com/libraries/gsap), [SweetAlert2](https://cdnjs.com/libraries/sweetalert2) and [Three.js](https://cdnjs.com/libraries/three.js).
- Additional version clues — [jQuery](https://cdnjs.com/libraries/jquery), [Vue](https://cdnjs.com/libraries/vue) and [Bootstrap](https://cdnjs.com/libraries/twitter-bootstrap).

### Earlier reference

The reference reviewed was [tomnomnom/wappalyzer](https://github.com/tomnomnom/wappalyzer), shown by GitHub as a fork of EugenT/Wappalyzer. The review used the visible `master` branch. An exact HEAD hash could not be verified. The [npm driver](https://github.com/tomnomnom/wappalyzer/blob/master/src/drivers/npm/package.json) identifies Wappalyzer as the author and reports 6.10.62 for that package. This version does not identify a Git revision.

The repository [LICENSE](https://github.com/tomnomnom/wappalyzer/blob/master/LICENSE) and [contribution guide](https://github.com/tomnomnom/wappalyzer/blob/master/CONTRIBUTING.md) specify GPLv3. No separate permissive grant for the fingerprint data was evident in the material reviewed. To keep this extension MIT-licensed, **no upstream code, rules, descriptions, data or artwork were copied, converted or ported**. There are no adapted upstream files or imported copyright notices. All detection rules ship locally.

| Reference reviewed | Independent Recon Buddy implementation |
| --- | --- |
| [Specification](https://github.com/tomnomnom/wappalyzer#specification) and [technology JSON example](https://github.com/tomnomnom/wappalyzer/blob/master/src/technologies/a.json) | Local rules distinguish DOM markers, generator values, scripts, stylesheets, resource paths and fixed global properties. |
| [Matcher](https://github.com/tomnomnom/wappalyzer/blob/master/src/wappalyzer.js) | Accumulate direct evidence, deduplicate numeric clues and retain conflicts. No implied dependencies, raw HTML searches, cookies, DNS checks or probes. |
| [Validation scripts](https://github.com/tomnomnom/wappalyzer/blob/master/package.json) | Upstream declares lint, schema validation and a custom validator. This project uses its own offline Node fixtures. |

## Permissions and privacy

| Permission | Use |
| --- | --- |
| [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) | Temporary access to the tab after you invoke the extension. Collection waits for Scan. |
| `scripting` | Read DOM clues in an isolated world and check fixed global names and numeric versions in the same document’s page world. Neither function receives options or secrets. |
| `storage` | Local preferences and manually saved snapshots, plus a separate session credential. |
| Optional HTTPS access to `api.openai.com` or `api.groq.com` | Requested for the selected provider when saving its key. No blanket site permission. |

No telemetry, remote scripts or background traffic collection. **Copy host** and **Copy stack** use the clipboard. External shortcut buttons show their destination. Clicking one opens a new tab and shares the hostname with **dns.google** or **crt.sh**. Avoid sharing private hostnames. You can turn these buttons off in Settings.

## Optional AI

1. In **Settings** choose OpenAI or Groq. Verify the fixed HTTPS endpoint and enter a Chat Completions model ID available to your account. Suggested IDs can change.
2. Enter your own key and save. Grant the selected provider permission. Saving makes no test request.
3. Reopen the popup, scan, open **Assistant** and select findings. Choose a summary, stack explanation, manual review ideas, version explanation, Markdown draft or follow-up question.
4. Review the version checkbox. The version task preselects it. Keep private information out of questions. Choose **Preview request**, inspect the destination and text, then **Confirm and send**. Editing inputs cancels the preview.

The service worker sends the displayed names, optional version numbers, task and any typed question with fixed safety instructions, the model ID and bearer authentication. No hostname, title, history, URLs, raw page data, evidence strings, previous replies or notes are attached. Questions are fresh requests. The provider sees network metadata such as your IP. Its retention policy and charges apply. A successful response replaces the editable note. Verify AI output independently. No suggested checks run automatically.

The key stays in [Chrome session storage](https://developer.chrome.com/docs/extensions/reference/api/storage#property-session), in browser memory accessible to trusted extension contexts. It is cleared by browser restart, extension reload, disable or update. **Settings → Clear API key** removes it immediately. This does not revoke a provider key, cancel in-flight requests or remove browser host grants. Manage grants in Chrome. Local debugging, compromised extension code or a compromised device can expose secrets. Use a limited key.

## Troubleshooting

- **Manifest missing** — extract the archive and select the folder directly containing `manifest.json`.
- **Page unavailable** — browser pages, extension stores, IPv6 literals and restricted tabs are unsupported. Check site access and reopen on a regular page.
- **Few findings** — wait for rendering and scan again. Bundling, nested frames or unsupported markers can hide clues.
- **AI off or request failed** — check the session key, host permission, model, quota and connection. A timeout or unsupported response leaves your note intact.

## Development

Run `npm test` or `node test.js` with Node 22+. No install is needed. Offline tests compare manifests, exercise matching and report formatting, and mock Chrome and provider calls. They do not launch a browser.

Rules ship as reviewed JavaScript. The local index ships with the source. No synchronization or build step is required to load it. For a cdnjs change, check the package listing, edit its literal `cdnFiles` arguments and provenance link, add a typed resource fixture and a near miss, then run `npm test` before reloading. For updates, confirm the marker against a public product example or an authorized local fixture. Record its origin and review any license terms before contributing. Never paste third-party rule sets into the catalog.

Extend [signals.js](extension/signals.js) only for fixed selectors or property paths. Add bounded signatures in [catalog.js](extension/catalog.js) with a name, category, description, alternative signal patterns and optional confidence. Keep matches limited to safe fragments. Capture only explicit versions in group one. Include positive, negative and conflict fixtures in [test.js](test.js). Keep both manifests aligned, check both load paths and avoid private data in issues or pull requests.

## License

[MIT](LICENSE)
