# Offline fingerprint migration

The project owner identified the supplied dataset as their original work and authorized integration into Recon Buddy. No separate license file or revision was present in the supplied directory. Keep the ownership statement, preserve any accompanying notices and confirm distribution terms before publishing. The existing MIT license covers the converter. Each unit carries its relative source path and SHA-256 digest of the original file.

## Review one unit

Use Python 3.9+ from the repository root. Set SOURCE to the external directory containing groups.json, categories.json and technologies/. The default command validates the full tree and prints an inventory. No command writes project files automatically.

```sh
python3 -B tools/test_fingerprints.py
python3 -B tools/fingerprints.py "$SOURCE"
python3 -B tools/fingerprints.py "$SOURCE" --emit groups.json/1
```

The last command prints one JSON object to stdout. Review it before saving. Process group IDs then category IDs numerically, one record per commit. Next use the exact relative technology filename and one-based batch number, such as `technologies/_.json/1`. Files and names sort by Unicode code point. Each part covers at most 350 original records, including skips. Check digests against prior parts and stop if a source changed. Validate referenced records against the source and the already approved metadata. Run the tooling tests and `npm test` before each commit, stage only reviewed paths, report the hash and counts, then wait for approval.

## Candidate format

The development tool produces review candidates only. Neither extension package loads them yet. A product maps to category IDs and their group IDs. The index key combines a signal type with a literal. Each value lists tuples of product name, path or version prefix, explicit version flag and optional source confidence. Confidence is a rule annotation, not a probability.

- Script tokens require an exact host and a literal path. A trailing slash denotes a directory prefix. Never include query strings or credentials.
- Generator tokens require a product boundary. Only recognized numeric capture templates with an explicit first-group version instruction set the flag. Runtime verification must bound dotted numbers, retain conflicting versions with their evidence and omit raw inputs.
- DOM tokens cover simple selectors. Global names are restricted to existing presence checks. Review specificity and name overlap with the existing catalog before activation.
- Unsupported signals, unsafe syntax, ambiguous case collisions, prerequisite-dependent records and duplicate tokens are counted separately. Implications provide no direct evidence. Each condition counts once, including individual nested DOM checks. Records without retained conditions are omitted.

Keep provider settings, snapshots and private data outside all fixtures. No source regex executes during conversion. The runtime integration and browser checks are separate later steps.
