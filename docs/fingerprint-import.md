# Offline fingerprint migration

The project owner identified the supplied dataset as their original work and authorized integration into Recon Buddy. No separate license file or revision was present in the supplied directory. Keep the ownership statement, preserve any accompanying notices and confirm distribution terms before publishing. The existing MIT license covers the converter. Each unit carries its relative source path and SHA-256 digest of the original file.

## Review one unit

Use Python 3.9+ from the repository root. Set SOURCE to the external directory containing groups.json, categories.json and technologies/. The default command validates the full tree and prints an inventory. No command writes project files automatically.

```sh
python3 -B tools/test_fingerprints.py
python3 -B tools/fingerprints.py "$SOURCE"
python3 -B tools/fingerprints.py "$SOURCE" --emit groups.json/1
```

The last command prints one JSON object to stdout. Review it before saving. Process group IDs then category IDs numerically, one record per commit. Next use the exact relative technology filename and one-based batch number, such as `technologies/_.json/1`. Files and names sort by Unicode code point. Each part covers at most 350 original records, including skips. Check digests against prior parts and stop if a source changed. Validate referenced records against the source and the already approved metadata. Run the tooling tests and `npm test` before each commit, stage only reviewed paths, and report the hash and counts in the ledger.

## Candidate format

The development tool produces review candidates. The extension imports reviewed units through a static module index. A product maps to category IDs and their group IDs. The index key combines a signal type with a literal. Each value lists tuples of product name, path or version prefix, explicit version flag and optional source confidence. Confidence is a rule annotation, not a probability.

- Script tokens require an exact host and a literal path. A trailing slash denotes a directory prefix. Never include query strings or credentials.
- Generator tokens require a product boundary. Only recognized numeric capture templates with an explicit first-group version instruction set the flag. Runtime verification must bound dotted numbers, retain conflicting versions with their evidence and omit raw inputs.
- DOM tokens cover simple selectors. Global names are restricted to existing presence checks. Review specificity and name overlap with the existing catalog before activation.
- Unsupported signals, unsafe syntax, ambiguous case collisions, prerequisite-dependent records and duplicate tokens are counted separately. Implications provide no direct evidence. Each condition counts once, including individual nested DOM checks. Records without retained conditions are omitted.

Keep provider settings, snapshots and private data outside all fixtures. No source regex executes during conversion. Browser verification remains separate from offline tests.


## Reproduce and verify

Store each emitted JSON object prefixed with the literal `export default ` in the corresponding [ledger](fingerprint-ledger.md) path. Use a new file and review changes before replacing an earlier unit. The wrapper is the only added content. No external source directory is required at runtime.

```sh
python3 -B tools/test_fingerprints.py
python3 -B tools/fingerprint_files.py "$SOURCE"
node tools/test-fingerprints.mjs
npm test
```

The file check regenerates every unit in memory and compares exact bytes, digests and index order. Use `--write-index` on the file checker to regenerate the import list after reviewing all batches. Update its file allowlist and tests deliberately for new paths or batch counts. The browser packager uses `package_files()` to include reviewed modules and preserve their subdirectories. Run `npm run package` and `npm run validate` in the dual-browser workspace after changes.

## Coverage limits

The converter skipped 13,827 conditions. Each batch records one reason per skip. Unsupported inputs include general page URLs, headers, cookies, DNS, XHR, certificates, probes, robots files, source text, script bodies, arbitrary DOM attributes and unapproved JavaScript properties. The converter withholds all rules from case-colliding records and products needing prerequisites or exclusions. It discards unsupported version and confidence instructions. No product descriptions, icons or website URLs were imported.

A second pass suppresses 102 candidates including identical literals claimed by different products, script filenames parsed as hosts and broad Google tag or payment asset clues. The remaining 1,980 rules cover 1,915 indexed names. The browser matches those by signal key, with at most 2,500 script references, 20 generators, 256 marker inputs and 32 runtime signals. It limits indexed comparisons to 10,000 and total findings to 300. Reaching a work or finding limit marks the scan partial. Repeated clues merge under the canonical name. Distinct numeric versions remain attached to their evidence. Groups and categories are combined when the same product matches both catalogs.

The 161 local data modules occupy 212,960 bytes before ZIP compression. Counts describe this specific migration. Product aliases and overlap with the hand-written catalog mean that counts cannot simply be added. Never infer vulnerability, runtime execution or server configuration from a reference.
