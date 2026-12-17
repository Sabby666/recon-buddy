# Recon Buddy

**On-demand technology profiling for Chrome and Chromium.** Check the evidence behind a match, compare it with an earlier visit and copy a report. The core extension runs locally without an account, API key, backend or build step.

[Install](#installation) · [Privacy](#permissions-and-privacy) · [AI setup](#optional-ai) · [Contribute](#development) · [MIT](LICENSE)

![UI illustration showing local evidence, a snapshot comparison and an optional request preview](docs/images/overview.svg)

*UI illustration with sample data. This is a diagram of the workflow.*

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

The [local catalog](extension/catalog.js) covers 54 technologies across CMSs, site generators, commerce, payments, frameworks, libraries, analytics, CDNs and hosting. It is intentionally smaller than Wappalyzer’s maintained database. High and Medium describe local rule specificity. They are not probabilities. Multiple weak matches do not add up to High. A matching resource can be unused, a global can be spoofed and a CDN can serve just one file.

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

Rules ship as reviewed JavaScript. There is no upstream synchronization, generated dump or build step. For a cdnjs change, check the package listing, edit its literal `cdnFiles` arguments and provenance link, add a typed resource fixture and a near miss, then run `npm test` before reloading. For updates, confirm the marker against a public product example or an authorized local fixture. Record its origin and review any license terms before contributing. Never paste third-party rule sets into the catalog.

Extend [signals.js](extension/signals.js) only for fixed selectors or property paths. Add bounded signatures in [catalog.js](extension/catalog.js) with a name, category, description, alternative signal patterns and optional confidence. Keep matches limited to safe fragments. Capture only explicit versions in group one. Include positive, negative and conflict fixtures in [test.js](test.js). Keep both manifests aligned, check both load paths and avoid private data in issues or pull requests.

## License

[MIT](LICENSE)
