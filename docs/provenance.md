# Detection provenance

## Independent browser evidence

The [evidence index](catalog.md) records a public reference and two original fixtures per detection. Sources include product integration guides, published HTML, project discussions and CDN file listings. A reference documents a particular observable clue. Coverage of other distribution channels or releases is not assumed.

[Additional rules](../extension/additions.js) use independently written conditions on filenames, hosts, attributes and protocol names. For example the [OpenAI Ads installation guide](https://developers.openai.com/ads/measurement-pixel) identifies the pixel loader, while [navigation timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/nextHopProtocol) supplies the negotiated protocol. A reference to an advertising script cannot establish that an event was transmitted. The fixed labels for GA4 and Floodlight replace identifiers before matching.

The extension bundles no vendor scripts, upstream lists or copied rule definitions. The references remain with their publishers. Updates are manual. Verify the public signal, review the retained excerpt for privacy, edit the local rule and evidence row together, then run `npm test`, `npm run package` and `npm run validate`.

## ProjectDiscovery review and independent cdnjs rules

[Wappalyzergo](https://github.com/projectdiscovery/wappalyzergo) was reviewed on `main`. The newest commit visible in the available [history](https://github.com/projectdiscovery/wappalyzergo/commits/main/) was [50c00c4a9dbea2a9145097714691d3c5b253177d](https://github.com/projectdiscovery/wappalyzergo/commit/50c00c4a9dbea2a9145097714691d3c5b253177d). Live HEAD could not be independently verified. No files from this revision are bundled.

| Material reviewed | License and use |
| --- | --- |
| [fingerprints.go](https://github.com/projectdiscovery/wappalyzergo/blob/main/fingerprints.go), [patterns.go](https://github.com/projectdiscovery/wappalyzergo/blob/main/patterns.go), [versions.go](https://github.com/projectdiscovery/wappalyzergo/blob/main/versions.go) and [version tests](https://github.com/projectdiscovery/wappalyzergo/blob/main/versions_test.go) | [MIT](https://github.com/projectdiscovery/wappalyzergo/blob/main/LICENSE.md), Copyright (c) 2021 ProjectDiscovery, Inc. Reviewed signal grouping, capture-based version extraction, confidence annotations and version selection. No Go implementation or tests were ported. |
| [fingerprints_data.json](https://github.com/projectdiscovery/wappalyzergo/blob/main/fingerprints_data.json) | The [README](https://github.com/projectdiscovery/wappalyzergo#readme) credits two data sources. The combined file did not establish a separate permissive grant for individual records. No fingerprints, confidence numbers or implications were imported. |
| enthec/webappanalyzer, [sample technology file](https://github.com/enthec/webappanalyzer/blob/main/src/technologies/l.json) | [GPLv3](https://github.com/enthec/webappanalyzer/blob/main/LICENSE). No separate permissive data notice found in the reviewed material. |
| HTTPArchive/wappalyzer, [sample technology file](https://github.com/HTTPArchive/wappalyzer/blob/main/src/technologies/l.json) | [GPLv3](https://github.com/HTTPArchive/wappalyzer/blob/main/LICENSE). No separate permissive data notice found in the reviewed material. |

Recon Buddy remains MIT-licensed. Script sources map to script URLs, generator metadata to generator tags, and DOM and JS clues to fixed selectors and properties. Stylesheet rules check link paths only. There is no raw body or inline code matching, cookie access, general header collection, automated DNS lookup, port scan, implied technology expansion or remote rule update.

The independent `cdnFiles` helper in [catalog.js](../extension/catalog.js) accepts literal package and file names. It compiles anchored script or stylesheet rules for `cdnjs.cloudflare.com/ajax/libs/<package>/<version>/<file>`. It rejects malformed entries and accepts no regex input. Only the reviewed path fragment and version are kept as evidence. Mirrors, renamed files, version aliases and prereleases do not match this rule format.

The following public package listings document the filenames used to write these local rules. No library code or upstream fingerprint definitions were included.

- New detections — [Leaflet](https://cdnjs.com/libraries/leaflet), [Quill](https://cdnjs.com/libraries/quill), [Highlight.js](https://cdnjs.com/libraries/highlight.js), [Animate.css](https://cdnjs.com/libraries/animate.css), [Font Awesome](https://cdnjs.com/libraries/font-awesome), [GSAP](https://cdnjs.com/libraries/gsap), [SweetAlert2](https://cdnjs.com/libraries/sweetalert2) and [Three.js](https://cdnjs.com/libraries/three.js).
- Additional version clues — [jQuery](https://cdnjs.com/libraries/jquery), [Vue](https://cdnjs.com/libraries/vue) and [Bootstrap](https://cdnjs.com/libraries/twitter-bootstrap).

## Earlier reference

The reference reviewed was [tomnomnom/wappalyzer](https://github.com/tomnomnom/wappalyzer), shown by GitHub as a fork of EugenT/Wappalyzer. The review used the visible `master` branch. An exact HEAD hash could not be verified. The [npm driver](https://github.com/tomnomnom/wappalyzer/blob/master/src/drivers/npm/package.json) identifies Wappalyzer as the author and reports 6.10.62 for that package. This version does not identify a Git revision.

The repository [LICENSE](https://github.com/tomnomnom/wappalyzer/blob/master/LICENSE) and [contribution guide](https://github.com/tomnomnom/wappalyzer/blob/master/CONTRIBUTING.md) specify GPLv3. No separate permissive grant for the fingerprint data was evident in the material reviewed. To keep this extension MIT-licensed, **no upstream code, rules, descriptions, data or artwork were copied, converted or ported**. There are no adapted upstream files or imported copyright notices. All detection rules ship locally.

| Reference reviewed | Independent Recon Buddy implementation |
| --- | --- |
| [Specification](https://github.com/tomnomnom/wappalyzer#specification) and [technology JSON example](https://github.com/tomnomnom/wappalyzer/blob/master/src/technologies/a.json) | Local rules distinguish DOM markers, generator values, scripts, stylesheets, resource paths and fixed global properties. |
| [Matcher](https://github.com/tomnomnom/wappalyzer/blob/master/src/wappalyzer.js) | Accumulate direct evidence, deduplicate numeric clues and retain conflicts. No implied dependencies, raw HTML searches, cookies, DNS checks or probes. |
| [Validation scripts](https://github.com/tomnomnom/wappalyzer/blob/master/package.json) | Upstream declares lint, schema validation and a custom validator. This project uses its own offline Node fixtures. |
