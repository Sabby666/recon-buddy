<p align="center">
  <img src="docs/images/logo.svg" width="76" height="76" alt="Recon Buddy logo, a mint robot inside a scan frame">
</p>

<h1 align="center">Recon Buddy</h1>

<p align="center">
  <strong>See what powers a page, inspect the evidence, and track what changes.</strong><br>
  Chrome / Chromium 112+ &nbsp; · &nbsp; Firefox Desktop 153+ &nbsp; · &nbsp; Manifest V3
</p>

<p align="center">
  <a href="#quick-start">Install</a> · <a href="#how-detection-works">Detection</a> · <a href="#privacy-and-permissions">Privacy</a> · <a href="#optional-ai">AI setup</a> · <a href="#troubleshooting">Help</a> · <a href="#development">Contribute</a>
</p>

Recon Buddy is a browser extension for developers, site owners, and authorized reviewers. Click **Scan current tab** to identify technologies and public business details on the loaded page. Review the clues, copy a report, or compare it with a previous visit. **Local scans need no account, backend, or API key.**

Use Recon Buddy only on sites you own or have permission to assess.

## Preview

![UI illustration of a WordPress generator match, a company name and email with sources, a version change between snapshots, and an optional AI confirmation](docs/images/overview.svg)

*UI illustration with sample data. Real browser screenshots and a recorded demo are still needed.*
<!-- Capture the popup, expanded evidence, Company, Reports and AI settings on an authorized fixture. Keep real keys and personal details out of docs/images/. -->

| View | What you can do |
| --- | --- |
| **Findings** | Search matches, filter by group or category, and expand a technology to see its evidence, confidence, and version clues. |
| **Company** | Check where each business detail came from and choose which contact fields to copy. |
| **Reports** | Copy all findings as JSON or Markdown, save a local snapshot, and compare visits to the same hostname. |
| **Assistant** | Edit a note offline or preview selected observations before asking a provider for a draft. |

## Quick start

### Chrome or Chromium

1. Download and extract the repository or clone it locally. No build is required.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked**. Choose the repository root or its [extension/](extension/) directory. Both contain a Chrome manifest. Load only one copy.

If you built `dist/recon-buddy-chrome.zip`, extract it and choose the folder containing `manifest.json`.

### Firefox Desktop

1. From the repository root, run `npm run package` with [the development tools](#development) installed.
2. Open `about:debugging#/runtime/this-firefox` and choose **Load Temporary Add-on**.
3. Select **`dist/firefox/manifest.json`**. Repeat after restarting Firefox.

The [packager](tools/package.py) gives Firefox a module background script and Chrome a module service worker. Both load the same JavaScript. The local ZIPs are unsigned. Use [temporary installation](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/) for Firefox development. Regular Firefox distribution requires [signing](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).

### Try a first scan

Open an authorized HTTP or HTTPS page, wait for it to render, then open Recon Buddy from the browser toolbar. Click **Scan current tab** and expand a finding. To track a deployment, choose **Reports → Save snapshot**, revisit the page after deployment, scan again, and select the earlier snapshot.

Open **Settings** in the popup to configure shortcuts, manage history, connect AI, or browse the **Technology directory**.

## How detection works

The [scanner](extension/scan.js) samples the top document on demand. It matches those signals against bundled rules without loading linked files, following links, or entering frames.

| Signal | What it can tell you |
| --- | --- |
| Generator tags and DOM markers | A WordPress generator string can carry a version. An Angular attribute or styled-components style tag can identify a framework. |
| Script, stylesheet, image, and frame references | Hosts and paths can identify a library, payment widget, analytics loader, or CDN. A reference alone cannot prove that code ran. |
| Selected JavaScript properties | Fixed paths can expose a library or its numeric version. The scanner skips getters and never enumerates the page's global keys. |
| Hostname and navigation timing | A hosting suffix or Server-Timing name can supply a clue. HTTP/3 requires the top navigation to report `h3`. |

**Read the evidence first.** High and Medium describe rule specificity. A numeric “rule confidence” comes from the source data. Neither is a probability. Repeated weak clues do not raise confidence.

| Example observation | How to read the result |
| --- | --- |
| Generator says `WordPress 6.5.2` | The page explicitly names a version. |
| Only a `/wp-content/` resource | WordPress · **Version not detected.** |
| Two clues both say `1.9.4` | One version, with the supporting evidence retained. |
| jQuery script says `3.6.0`, runtime says `3.7.1` | Both appear under **Conflicting versions**. JSON pairs each version with its source in `versionEvidence`. |

Only explicit dotted numeric clues qualify. Hashes, cache parameters, and current release numbers do not supply missing versions. **Inferred only** lists associations separately. A WordPress match might suggest PHP, but it cannot establish the server language or version. Suggestions stay separate in reports and never enter counts, snapshots, AI selections, or further inference.

<details>
<summary><strong>Catalog coverage and sampling limits</strong></summary>

The [evidence index](docs/catalog.md) documents 135 hand-written detections. The imported directory contains **7,728 records** in **109 categories** and **17 groups**. Search Settings by name or filter by coverage to inspect prerequisites, source batches, and exclusions. Directory entries include products with no usable page clue.

| Source | Conversion | Result |
| --- | --- | --- |
| 27 files · 15,909 conditions | 9,202 converted · 6,707 skipped | 9,032 individual clues · 162 shared · 8 disabled |

Shared clues require independent support. Prerequisites constrain direct matches. After aliases and prerequisite checks, 5,327 distinct imported names have candidate paths. This is an upper bound. Hand-written rules overlap with the directory, so the counts cannot be added together.

The scanner samples up to 2,500 resource references, 20 generator tags, 20 elements per versioned selector, and 32 navigation timing names. Resource hosts plus paths over 1,024 characters are skipped. Evidence omits full resource URLs, query strings, and measurement IDs. See the [migration ledger](docs/fingerprint-ledger.md) for per-file counts.

</details>

A complete scan means the configured checks finished. Bundles can hide libraries and pages can misstate versions. The extension does not intercept requests, inspect general response headers or cookies, probe DNS, or scan ports. A CDN asset cannot identify the origin server. Coverage is best-effort, differs from Wappalyzer, and cannot establish vulnerabilities.

## Company details

**Company** shows what the page claims. Details may be incomplete, stale, or inaccurate. A site name may be a brand, and one page can describe several organizations.

The [extractor](extension/company.js) checks selected Organization and LocalBusiness markup, Open Graph metadata, visible contact sections, email and phone links, same-origin contact links, and recognized social profile links. Addresses require business markup. Each field carries a source label such as **JSON-LD Organization** or **mailto link**. No profile or contact page is fetched.

**Copy text** and **Copy JSON** exclude email, phone, address, and social fields by default. Check the groups you want and review free text before sharing. These choices are independent of AI selection. Company fields stay out of technology reports and snapshots.

## Privacy and permissions

| Your action | Where the data goes |
| --- | --- |
| Scan, filter, or preview | The extension processes the page locally. Page titles stay in the popup. Preview and cancellation make no provider request. |
| Copy | The system clipboard receives the selected output. Technology reports include the hostname, time, scan status, all findings, separate inferences, and limitations. Clipboard managers may retain copies. |
| Save snapshot | Local history keeps the latest 20 snapshots across all hosts, including hostname, timestamp, partial status, and direct findings. **Settings → Clear history** removes them. |
| Open DNS or Certificates | A new tab shares the hostname with the displayed service, `dns.google` or `crt.sh`. Disable these shortcuts in Settings. |
| Save a new key or list models | The selected provider receives authentication and a model-list request. No page or contact data is included. |
| Confirm a technology task | The provider receives the model, instructions, selected technology names, optional observed versions, and any follow-up question you enter. |
| Confirm a company task | The provider receives the model, instructions, and selected field labels and values. Selecting a website or social profile shares its URL. Source annotations stay local. |

Generation requests include authentication. Recon Buddy does not automatically attach the scan hostname, page URL, title, HTML, browsing history, or earlier replies. Review selected fields and questions for sensitive information. Providers can see your IP address, charge for requests, and retain data under their own policies.

### Browser permissions

| Permission | Why it is requested |
| --- | --- |
| `activeTab` | Temporary access to the tab where you invoke the extension. |
| `scripting` | Read page markers, selected runtime properties, and business details after you click Scan. Page scripts receive no key or settings. |
| `storage` | Save preferences and optional snapshots locally. Keep the credential in separate session storage. No browser sync or telemetry. |
| Optional HTTPS hosts | Both manifests list the five API hosts below and `https://*/*` for custom endpoints. Saving a key requests only the selected HTTPS host. No always-on host grant is required. |
| Firefox optional data consent | `authenticationInfo` and `websiteContent` for AI, `personallyIdentifyingInfo` for company tasks, and `browsingActivity` for selected company links or external lookups. |

Denying optional access leaves local scanning available. Browser grants can persist after a key is cleared. Revoke them in the browser's extension settings.

## Optional AI

1. In **Settings**, choose a provider and check the displayed model-list and generation endpoints. Enter a session key, click **Save & list models**, and grant access. **Save settings** also starts discovery when you enter a new key.
2. Search **Model ID** or type an ID manually. Save and reopen the popup. Discovery reads the first response page, up to 1,000 entries. Some account-visible models cannot generate text with the selected API.
3. Scan, then open **Assistant** to select up to 50 findings, or **Company → Choose fields for AI** to select individual values. Findings and company fields start unchecked. **Explain version clues** turns on version sharing for the findings you select.
4. Click **Preview request** to inspect the provider, host, model, exact URL, and JSON body. Authentication headers stay hidden. Choose **Cancel** or **Confirm and send** for one request.

Use the assistant to explain the stack, review version clues, suggest manual checks, draft Markdown, or answer a follow-up. Company tasks summarize selected details, suggest a category, draft a contact card, or highlight gaps. The extension fills company drafts with selected values locally. AI has no browsing tools. **Review every draft.** A reply replaces the editable note, so copy anything you want to keep before sending or closing the popup.

<details>
<summary><strong>Provider hosts, APIs, and custom endpoint setup</strong></summary>

| Provider | Host | API and authentication |
| --- | --- | --- |
| OpenAI | `api.openai.com` | [Models](https://developers.openai.com/api/reference/resources/models/methods/list) and [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create), bearer key |
| Google Gemini | `generativelanguage.googleapis.com` | [Models](https://ai.google.dev/api/models) with generateContent support and [GenerateContent](https://ai.google.dev/api/generate-content), [x-goog-api-key](https://ai.google.dev/gemini-api/docs/quickstart) |
| Groq | `api.groq.com` | [Models](https://console.groq.com/docs/models) and [Chat Completions](https://console.groq.com/docs/api-reference) under `/openai/v1`, bearer key |
| DeepSeek | `api.deepseek.com` | [Models](https://api-docs.deepseek.com/api/list-models/) and [Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion), bearer key |
| Anthropic | `api.anthropic.com` | [Models](https://platform.claude.com/docs/en/api/models/list) and [Messages](https://platform.claude.com/docs/en/api/messages/create), x-api-key and [API version](https://platform.claude.com/docs/en/api/versioning) 2023-06-01 |

### Custom HTTPS server

**Only configure a server you trust. It receives your key directly.** Enter the API base including the version segment. The extension appends `/chat/completions` for OpenAI compatibility or `/messages` for Anthropic compatibility. The list defaults to `/models` under the base. Override it with an absolute path or same-origin HTTPS URL. Choose `id`, `name` or `model` for entries in a top-level array, `data` or `models`. No arbitrary headers, executable mappings, redirects, embedded credentials, query strings, fragments, nonstandard ports or IP literals are supported.

Validation rejects localhost, single-label hosts and known local suffixes. It cannot prove where a public-looking domain resolves or prevent DNS rebinding. There is no DNS probe. Verify the destination yourself and use a limited provider key.

</details>

**Key lifetime.** AI stays off if session storage is unavailable. Restarting the browser or reloading the extension may clear the key. Saving a different provider or custom configuration removes the previous credential. **Clear API key** removes the stored key immediately. It cannot recall a request, revoke a provider key, or protect against a compromised device.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Chrome cannot find the manifest | Select the extracted folder directly containing `manifest.json`. Check the browser minimum above. |
| Firefox reports corruption or a disabled service worker | Rebuild and load `dist/firefox/manifest.json` temporarily. Both source manifests target Chrome. Renaming a ZIP to XPI does not sign it. |
| Page unavailable | Use a regular HTTP or HTTPS page. Browser internals, extension stores, restricted tabs, and IPv6 literals are unsupported. |
| Partial scan, missing versions, or empty Company | Wait for rendering and rescan. Check sampling warnings. Frames, malformed markup, inaccessible properties, and unversioned bundles can leave gaps. Company extraction can fail independently. |
| AI unavailable or no models | Check session storage, host consent, endpoint, model ID, and quota. Check the key for 401, account access for 403, and retry later for 429. Try manual model entry if discovery fails. |
| Copy blocked | Focus the popup and click the copy button directly. |

## Development

Recommended tools are Node.js 22.12+ with npm and Python 3.9+ as `python3`. Run from the repository root. No dependency installation is needed.

```sh
npm test
npm run package
npm run validate
```

| Command | Scope |
| --- | --- |
| `npm test` | Offline detection, contact extraction, redaction, reports, mocked providers, reproducible packages, and simulated background modules |
| `npm run package` | Write `dist/recon-buddy-chrome.zip`, `dist/recon-buddy-firefox.zip`, and the unpacked `dist/firefox/` directory |
| `npm run validate` | Check build outputs against the current files, manifest references, permissions, and packaging allowlist |

These checks do not exercise live browsers or providers. Before release, load both targets on an authorized fixture. Test scanning, comparison, contact exclusions, permission denial, AI preview cancellation, key clearing, and restart behavior.

### Contribute a detection

1. Document a specific browser-visible signal with a public source, provenance, and reuse terms. Keep fixtures synthetic.
2. Add a bounded rule to [catalog.js](extension/catalog.js) or [additions.js](extension/additions.js). Put fixed selectors and property paths in [signals.js](extension/signals.js). Capture an explicit version in group one when supported.
3. Add a row to the [evidence index](docs/catalog.md) with a positive fixture and near miss. The offline suite reads this table. Add version, conflict, and redaction cases to [test.js](test.js) as applicable.
4. Run all three commands above. Keep both Chrome manifests aligned and update the packaging allowlist for new runtime files. Exclude keys, personal scans, and generated packages from pull requests.

For imported records, follow the [incremental review workflow](docs/fingerprint-import.md) and preserve the source paths, hashes, notices, and [batch ledger](docs/fingerprint-ledger.md).

## License and provenance

[MIT License](LICENSE) · Copyright © 2026 Recon Buddy contributors.

The [provenance notes](docs/provenance.md) document the independently written rules and the Wappalyzer fork and ProjectDiscovery implementation reviewed for design ideas. Their code and fingerprint databases were not imported.

The project owner identified the separately supplied catalog as original work and authorized its integration. The supplied directory contained no separate license notice. Confirm redistribution terms before publishing the data.
