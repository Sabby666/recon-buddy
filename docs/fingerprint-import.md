# Offline fingerprint migration

The project owner identified the supplied dataset as their original work and authorized integration into Recon Buddy. No separate license file or revision was present in the supplied directory. Keep the ownership statement, preserve any accompanying notices and confirm distribution terms before publishing. The existing MIT license covers the converter. Each unit carries its relative source path and SHA-256 digest of the original file.

## Review one unit

Use Python 3.9+ from the repository root. Set SOURCE to the external directory containing groups.json, categories.json and technologies/. The default command validates the full tree and prints an inventory. No command writes project files automatically.

```sh
python3 -B tools/test_fingerprints.py
python3 -B tools/fingerprints.py "$SOURCE" --expanded
python3 -B tools/fingerprints.py "$SOURCE" --expanded --emit groups.json/1
```

The last command prints one JSON object to stdout. Review it before saving. Process group IDs then category IDs numerically, one record per commit. Next use the exact relative technology filename and one-based batch number, such as `technologies/_.json/1`. Files and names sort by Unicode code point. Each part covers at most 350 original records, including skips. Check digests against prior parts and stop if a source changed. Validate referenced records against the source and the already approved metadata. Run the tooling tests and `npm test` before each commit, stage only reviewed paths, and report the hash and counts in the ledger.

## Candidate format

The development tool produces review candidates. The extension imports reviewed units through a static module index. A product maps to category IDs and their group IDs. The index key combines a signal type with a literal. Each value lists tuples of product name, path or version prefix, explicit version flag and optional source confidence. Confidence is a rule annotation, not a probability.

- Resource tokens require an exact host or a label-bounded subdomain suffix and a literal path. A separate filename index checks only complete basenames. A trailing slash denotes a directory prefix. Never include query strings or credentials.
- Generator tokens require a product boundary. Only recognized numeric capture templates with an explicit first-group version instruction set the flag. Runtime verification must bound dotted numbers, retain conflicting versions with their evidence and omit raw inputs.
- DOM tokens cover simple selectors. Runtime slots allow fixed own data descriptors, without invoking getters. Presence requires an object or function. Explicit version slots accept only bounded dotted numeric strings. Review specificity and name overlap with the existing catalog before activation.
- Unsafe patterns, unsupported signals and duplicate conditions have per-record skip counts. Ambiguous shared clues require independent support. Implications provide no direct evidence. Each condition counts once, including individual nested DOM checks. Every record remains in the offline directory.

Keep provider settings, snapshots and private data outside all fixtures. No source regex executes during conversion. Browser verification remains separate from offline tests.


## Reproduce and verify

Store each emitted JSON object prefixed with the literal `export default ` in the corresponding [ledger](fingerprint-ledger.md) path. Use a new file and review changes before replacing an earlier unit. The wrapper is the only added content. No external source directory is required at runtime.

```sh
python3 -B tools/test_fingerprints.py
python3 -B tools/test_expanded.py
python3 -B tools/fingerprint_files.py "$SOURCE"
node tools/test-fingerprints.mjs
npm test
```

The file check regenerates every unit in memory and compares exact bytes, digests and index order. Use `--write-index` on the file checker to regenerate the import list after reviewing all batches. Update its file allowlist and tests deliberately for new paths or batch counts. The browser packager uses `package_files()` to include reviewed modules and preserve their subdirectories. Run `npm run package` and `npm run validate` in the dual-browser workspace after changes.

## Coverage limits

Schema 3 preserves the first conversion in each module for reproducible comparisons. Use the directory and extra index together with the original index. The original top-level kept and skipped counts describe the first pass only. Use `--expanded` for current counts. The strict file checker verifies every unit. Its optional `--migrating` switch also accepts the exact previous format during incremental upgrades.

The 27 input files contain 7,728 records and 15,909 conditions. Conversion accounts for 9,202 compiled literals and 6,707 skipped conditions. Among the compiled clues, 162 are shared and eight are disabled because they are too broad or incomplete. The 9,032 remaining clues include rules subject to prerequisites and exclusions. Some have no reachable prerequisite. Repeated aliases merge in scans while both original entries remain searchable. The 161 data modules occupy 1,031,122 bytes before compression.

The scanner reads the top document only. Limits include 2,500 resources, 20 generators, 256 marker inputs, 5,500 fixed property paths, 256 additional property hits, 10,000 indexed rule comparisons, 16 dependency passes and 300 findings. The scanner flags truncated resource, property, comparison and finding samples. Unresolved dependencies and cycles do not create matches. Each required product and category must have direct support. A competing observation can suppress a match. Shared clues cannot introduce a product on their own.

The converter handles selected URL forms, DOM resource references, literal markers, script filenames, plugin paths, generator tokens and restricted numeric captures. It never runs source expressions. Named properties use fixed descriptors up to three levels deep. Inputs such as access tokens, private storage and credentials are excluded. The Web Forms marker checks for a hidden element without reading its value. An SDK, marker or asset proves neither execution nor the server stack.

Only directory metadata and validated tokens ship. Unsupported inputs include unbounded regexes, general page URLs, raw HTML and inline scripts, arbitrary text and CSS, cookies, general response headers, DNS, certificates, probes, robots files and network monitoring. Forty records have no direct condition in the source. Suggestions and implications cannot make those detectable. No third-party rule downloads are required.

## Inferred associations

Every source implication is represented by its source and target names in the local related table. There are 1,413 links, separate from the 15,909 conditions. The converter checks target references and accepts only known annotation formats. It discards eight confidence and four version annotations because they describe a relationship rather than an observed release. A target already present among direct results is suppressed. Several sources suggesting the same target share one entry. No recursive expansion is performed.

The directory lists possible associations. Scans show them in a separate collapsible section and JSON exports include an inferred array with name and from fields. They cannot override exclusions, promote another match or change version evidence. Only directly matched products are available for snapshots, comparison and AI selection.

Additional match forms include typed WordPress plugin and theme paths, exact script basenames, generator strings containing punctuation, and fixed element markers. Only catalog literals are retained as evidence. The matcher ignores query parameters and cache versions for these paths. A single eligible branch of a source selector list can be retained, so matching every possible distribution is not guaranteed.
