"""Offline, deterministic inventory and single-batch conversion. Never execute source patterns."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata

BATCH = 350
LISTS = set("scriptSrc scripts html xhr url text css robots".split())
MAPS = set("js meta headers cookies probe dns".split())
LINKS = {"implies", "requires", "excludes"}
META = set("cats requiresCategory website icon description saas pricing oss cpe".split())
GLOBALS = set("React Vue jQuery Drupal Shopify Alpine axios moment Handlebars Prism Highcharts htmx".split())
SEPARATOR = r"\;"
CAPTURES = (r"([\d.]+)", r"([\d\.]+)", r"(\d+(?:\.\d+)+)")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate JSON key")
        result[key] = value
    return result


def encode(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"),
                       allow_nan=False) + "\n").encode()


def label(value):
    return (isinstance(value, str) and 0 < len(value) <= 128 and value == value.strip()
            and value.isprintable() and value not in {"__proto__", "constructor", "prototype"})


def references(ids, table, field):
    require(isinstance(ids, list) and all(type(i) is int and str(i) in table for i in ids)
            and len(ids) == len(set(ids)), "invalid reference in " + field)


def conditions(record):
    for field in sorted(record):
        value = record[field]
        if field in LISTS or (field == "dom" and isinstance(value, list)):
            require(isinstance(value, list), "expected list in " + field)
            for pattern in value:
                yield field, "", pattern
        elif field == "certIssuer":
            yield field, "", value
        elif field in MAPS:
            require(isinstance(value, dict), "expected object in " + field)
            for name, pattern in sorted(value.items()):
                patterns = pattern if field == "dns" else [pattern]
                require(isinstance(patterns, list), "invalid DNS field")
                for item in patterns:
                    yield field, name, item
        elif field == "dom":
            require(isinstance(value, dict), "invalid DOM field")
            for selector, opts in sorted(value.items()):
                require(isinstance(opts, dict), "invalid DOM condition")
                for part, obj in sorted((opts or {"exists": ""}).items()):
                    if part in {"attributes", "properties"}:
                        require(isinstance(obj, dict), "invalid DOM map")
                        for attr, pattern in sorted(obj.items()):
                            yield "dom." + part, (selector, attr), pattern
                    else:
                        require(part in {"exists", "text"}, "unknown DOM field")
                        yield "dom." + part, selector, obj
        else:
            require(field in META | LINKS, "unknown field " + field)


def load(root):
    tech = root / "technologies"
    require(tech.is_dir() and not tech.is_symlink(), "missing or linked technologies directory")
    paths = [root / "groups.json", root / "categories.json"]
    for path in sorted(tech.rglob("*")):
        require(not path.is_symlink(), "linked source")
        if path.suffix == ".json":
            paths.append(path)
    require(2 < len(paths) <= 1026, "unexpected file count")
    data, hashes, names = {}, {}, {}
    require(sum(p.stat().st_size for p in paths) <= 32_000_000, "source tree too large")
    for path in paths:
        key = path.relative_to(root).as_posix()
        require(path.is_file() and not path.is_symlink() and path.stat().st_size <= 4_000_000,
                "invalid or large file " + key)
        raw = path.read_bytes()
        hashes[key] = hashlib.sha256(raw).hexdigest()
        rows = json.loads(raw.decode("utf-8"), object_pairs_hook=unique)
        require(isinstance(rows, dict) and rows and all(isinstance(r, dict) for r in rows.values()),
                "invalid records in " + key)
        data[key] = rows
        if key.startswith("technologies/"):
            for name in rows:
                require(label(name) and name not in names, "invalid or duplicate technology " + name)
                names[name] = key
    groups, cats = data["groups.json"], data["categories.json"]
    for table in (groups, cats):
        for ident, row in table.items():
            require(re.fullmatch("[1-9][0-9]{0,7}", ident) and label(row.get("name")), "invalid metadata")
            if table is cats:
                require(set(row) == {"name", "priority", "groups"} and row["groups"]
                        and type(row["priority"]) is int and 1 <= row["priority"] <= 10, "invalid category")
                references(row["groups"], groups, "groups")
            else:
                require(set(row) == {"name"}, "invalid group")
    for name, key in names.items():
        row = data[key][name]
        require(row.get("cats"), "missing categories for " + name)
        references(row["cats"], cats, "cats")
        references(row.get("requiresCategory", []), cats, "requiresCategory")
        for field in sorted(LINKS):
            refs = row.get(field, [])
            require(isinstance(refs, list) and all(isinstance(x, str) and x.split(SEPARATOR)[0] in names
                                                   for x in refs), "broken " + field + " for " + name)
        for field, _, value in conditions(row):
            require(isinstance(value, str), "invalid pattern in " + field)
    return data, hashes


# Only compile a small grammar to literal tokens. Source regexes never reach the matcher.
def translate(field, key, raw):
    if len(raw) > 256 or (isinstance(key, str) and len(key) > 256):
        return None, "length"
    pattern, *tags = raw.split(SEPARATOR)
    confidence, version = None, False
    for tag in tags:
        if tag == r"version:\1" and not version:
            version = True
        elif re.fullmatch(r"confidence:(?:100|[1-9][0-9]?)", tag) and confidence is None:
            confidence = int(tag.split(":")[1])
        else:
            return None, "annotation"
    rule = None
    if field == "scriptSrc" and not version:
        # Strict hostname equality and optional exact file or directory prefix.
        literal = pattern.removeprefix("//").replace(r"\.", ".")
        host, _, path = literal.partition("/")
        if (not path.startswith("/") and re.fullmatch(r"[a-z0-9-]+(?:\.[a-z0-9-]+){1,8}", host)
                and all(0 < len(s) <= 63 and not s.startswith("-") and not s.endswith("-")
                        for s in host.split("."))
                and re.fullmatch(r"[a-z]{2,24}", host.rsplit(".", 1)[1])
                and re.fullmatch(r"[\w./-]{0,120}", path, re.ASCII) and ".." not in path):
            rule = ["script", host, "/" + path]
    elif field == "meta" and key.lower() == "generator":
        literal = pattern.removeprefix("^").removesuffix("$")
        suffix = ""
        if version:
            suffix = next((s + c for s in (" ", r"\s", " v", r"\sv") for c in CAPTURES
                           if literal.endswith(s + c)), None)
            if not suffix:
                return None, "version"
            literal = literal[:-len(suffix)]
        if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 !_-]{2,63}", literal):
            rule = ["generator", literal.lower(), "v" if suffix.startswith((" v", r"\sv")) else ""]
    elif field == "js" and key in GLOBALS and raw == "":
        rule = ["global", key, ""]
    elif field in ("dom", "dom.exists") and not version:
        selector = pattern if field == "dom" else key
        if (field == "dom" or not pattern) and re.fullmatch(
                r"(?:[.#][a-zA-Z][\w-]{5,63}|\[data-[a-z][\w-]{4,60}\]|[a-z]{2,24}-[a-z-]{3,40})",
                selector, re.ASCII):
            rule = ["marker", selector, ""]
    else:
        return None, "unsupported:" + field
    if not rule:
        return None, "outside-grammar"
    return (*rule, version, confidence), None


def convert(rows, collisions, cats):
    index, skips = defaultdict(list), Counter()
    products = {}
    for name in sorted(rows):
        row = rows[name]
        seen = set()
        blocked = ("collision" if name in collisions else
                   "dependency" if any(row.get(k) for k in ("requires", "requiresCategory", "excludes")) else None)
        for field, key, value in conditions(row):
            rule, reason = translate(field, key, value)
            if blocked or reason or rule in seen:
                skips[blocked or reason or "duplicate"] += 1
                continue
            seen.add(rule)
            signal, literal, path, version, confidence = rule
            index[signal + ":" + literal].append([name, path, version, confidence])
        if seen:
            products[name] = [sorted(row["cats"]), sorted({g for c in row["cats"] for g in cats[str(c)]["groups"]})]
    kept = sum(map(len, index.values()))
    return {"products": products, "index": index, "records": len(rows), "kept": kept,
            "skipped": dict(skips), "rules": kept + sum(skips.values())}


def batches(data, hashes, expanded=False):
    folded = defaultdict(list)
    for key, rows in data.items():
        if key.startswith("technologies/"):
            for name in rows:
                folded[unicodedata.normalize("NFKC", name).casefold()].append(name)
    collisions = {n for names in folded.values() if len(names) > 1 for n in names}
    for source, rows in data.items():
        base = {"schema": 1, "source": source, "sha256": hashes[source]}
        if source.startswith("technologies/"):
            names = sorted(rows)
            for offset in range(0, len(names), BATCH):
                part = {n: rows[n] for n in names[offset:offset+BATCH]}
                batch = offset // BATCH + 1
                result = {**base, "batch": batch,
                                          **convert(part, collisions, data["categories.json"])}
                if expanded:
                    from expanded import expand
                    result = expand(part, collisions, result, 2 if expanded == 2 else 3)
                yield f"{source}/{batch}", result
        else:
            for ident in sorted(rows, key=int):
                yield f"{source}/{ident}", {**base, "id": int(ident), "record": rows[ident]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--expanded", action="store_true")
    parser.add_argument("--emit", help="one exact unit identifier from the inventory")
    args = parser.parse_args()
    data, hashes = load(args.root)
    totals = Counter()
    for unit, output in batches(data, hashes, args.expanded):
        payload = encode(output)
        if args.emit:
            if args.emit == unit:
                sys.stdout.buffer.write(payload)
                return
            continue
        counts = dict(records=output.get("records", 1), products=len(output.get("products", {})),
                      rules=output.get("rules", 0), kept=output.get("kept", 0), bytes=len(payload))
        if "directory" in output:
            rows = output["directory"].values()
            counts.update(products=sum(bool(r[4]) for r in rows), kept=sum(r[4] for r in rows))
            print(unit, counts)
        else:
            print(unit, counts, output.get("skipped", {}))
        totals.update(counts)
    require(not args.emit, "unknown unit")
    totals["records"] -= len(data["groups.json"]) + len(data["categories.json"])
    totals["skipped"] = totals["rules"] - totals["kept"]
    print("Technology totals (bytes include metadata)", dict(totals))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RecursionError) as error:
        sys.exit(str(error))
