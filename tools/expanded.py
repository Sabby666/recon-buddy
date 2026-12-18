"""Second-pass literal conversion and loss accounting for the local directory."""
from collections import Counter, defaultdict
import re

from fingerprints import CAPTURES, SEPARATOR, conditions, translate

PRIVATE = re.compile(
    "password|passwd|token|secret|credential|cookie|session|api_?key|authkey|private|"
    "localstorage|sessionstorage|constructor|prototype|__proto__|location|document|"
    "email|user_?id|visitor_?id|fingerprint|creditcard|storage|clipboard|password|csrf|bearer|accesskey", re.I)
GENERIC = set("window globalThis config settings app site console data history self navigator top "
              "WebSocket crypto parent frames browser chrome analytics container tracking "
              "options events module exports require performance eventTarget stylesheet notification barcodeDetector scheduler navigation cookieStore trustedTypes history crypto XMLHttpRequest storage screen customElements fileReader dataLayer google WebAssembly caches indexedDB Worker Headers Request Response Option Image constructor Object Array String Function Promise Number Math Date JSON URL Proxy Map Set".lower().split())
IDENT = re.compile(r"[a-zA-Z_$][\w$]{0,63}", re.ASCII)
DOMAIN = re.compile(r"[a-z0-9-]+(?:\.[a-z0-9-]+){1,8}")
RESOURCE = re.compile(r"""(script|iframe|img|link)\[(src|href)\*=['"]([^'"]{4,160})['"]\]""")


def domain(value):
    host, _, path = value.removeprefix("//").partition("/")
    suffix = host.startswith(".")
    host = host.removeprefix(".").lower()
    if (not DOMAIN.fullmatch(host) or not re.fullmatch("[a-z]{2,24}", host.split(".")[-1])
            or host.endswith((".js", ".css")) or ".." in path or path.startswith("/")
            or not re.fullmatch(r"[\w./-]{0,100}", path, re.ASCII)
            or any(len(p) > 63 or p.startswith("-") or p.endswith("-") for p in host.split("."))):
        return None
    return ("." if suffix else "") + host, "/" + path


def extra(field, key, raw):
    if len(raw) > 256:
        return None
    pattern, *tags = raw.split(SEPARATOR)
    version = tags == [r"version:\1"]
    confidence = None
    if tags and not version:
        if len(tags) != 1 or not re.fullmatch(r"confidence:(?:100|[1-9][0-9]?)", tags[0]):
            return None
        confidence = int(tags[0].split(":")[1])
    if field == "js":
        parts = key.split(".")
        if (len(key) > 88 or len(parts) > 3 or PRIVATE.search(key)
                or parts[0].lower() in GENERIC or not all(IDENT.fullmatch(p) for p in parts)):
            return None
        if key == "Modernizr._version" and version and pattern == "^(.+)$":
            return "numeric", key, "", True, None
        if version and len(parts) > 1 and parts[-1].lower() in ("version", "__version__"):
            if pattern.removeprefix("^").removesuffix("$") in (*CAPTURES, "(.+)"):
                return "numeric", key, "", True, confidence
        if not pattern and not version and len(key.strip("_$")) >= 5:
            return "object", key, "", False, confidence
    if field == "scriptSrc":
        # The plugin slug is direct evidence. Ignore all cache/version parameters.
        plugin = re.fullmatch(r"/wp-content/plugins/([a-z0-9-]{4,70})/(.+)", pattern)
        if plugin and len(plugin[2]) <= 160 and plugin[2].startswith((".+", ".*")):
            return "plugin", plugin[1], "", False, confidence
        literal = pattern.replace(r"\.", ".").replace(r"\/", "/")
        if version:
            for capture in CAPTURES:
                for prefix in ("//unpkg.com/", "/npm/"):
                    if literal.startswith(prefix) and literal.endswith(("@"+capture, "@"+capture+"/")):
                        pkg = literal[len(prefix):].split("@"+capture)[0]
                        if re.fullmatch(r"(?:@[a-z0-9-]+/)?[a-z0-9.-]{3,60}", pkg):
                            return "package", pkg, prefix, True, confidence
        if not version:
            address = domain(literal)
            if address:
                return "script", *address, False, confidence
            if re.fullmatch(r"[a-zA-Z][\w-]{5,48}(?:\.min)?\.js", literal, re.ASCII):
                return "file", literal, "", False, confidence
    if field == "dom" and not tags:
        # Match only the presence of a Web Forms marker. Never read form values.
        if pattern == "input[name*='__VIEWSTATE']":
            return "marker", 'input[type="hidden"][name="__VIEWSTATE"]', "", False, None
        if pattern == "script[data-requiremodule^='oroui/']":
            return "marker", 'script[data-requiremodule^="oroui/"]', "", False, None
        if pattern.startswith("link[href*='catalog/view/theme/rgen-opencart/'],"):
            return "marker", 'link[rel~="stylesheet"][href*="catalog/view/theme/rgen-opencart/"]', "", False, None
        # A single supported branch is sufficient for a source OR selector.
        for branch in pattern.split(",")[:6]:
            node = RESOURCE.fullmatch(branch.strip())
            if node and (node[1] == "link") == (node[2] == "href"):
                address = domain(node[3])
                if address:
                    return {"img":"image", "link":"style", "iframe":"frame", "script":"script"}[node[1]], *address, False, None
        return None
    if field == "meta" and key.lower() == "generator" and version:
        literal = pattern.removeprefix("^").removesuffix("$")
        for capture in CAPTURES:
            for prefix in (" ", r"\s", " v", r"\sv"):
                trailer = "(?:" + prefix + capture + ")?"
                if literal.endswith(trailer):
                    product = literal[:-len(trailer)]
                    if re.fullmatch("[A-Za-z0-9][A-Za-z0-9 !_-]{2,63}", product):
                        return "optional", product.lower(), "v" if prefix.endswith("v") else "", True, None
    return None


def additional(field, key, raw):
    """Recognize reviewed syntax only. All returned tokens are literal strings."""
    if len(raw) > 256:
        return None
    pattern, *tags = raw.split(SEPARATOR)
    version = tags == [r"version:\1"]
    if tags and not version:
        return None
    literal = pattern.removeprefix("^").removesuffix("$").replace(r"\.", ".").replace(r"\/", "/")
    if field == "meta" and key.lower() == "generator":
        literal = literal.replace(r"\s", " ").replace(r"\(", "(").replace(r"\)", ")").strip()
        prefix = ""
        if version:
            captures = (*CAPTURES, "([0-9.]+)", "(.*)", "(.+)", r"(\d+\.\d+.*)")
            suffix = next((p+c for c in captures for p in (" v", " V", " ") if literal.endswith(p+c)), "")
            if not suffix:
                return None
            prefix = suffix[1] if suffix[1] in "vV" else ""
            literal = literal[:-len(suffix)]
        if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 _!./()-]{3,68}", literal):
            return "generator", literal.lower(), prefix, version, None
    if field == "dom" and not version:
        for branch in pattern.split(",")[:6]:
            branch = branch.strip()
            if re.fullmatch(r"(?:script|body|main|section|img|div|span|footer|form|html|nav|header|button|ul)[.#][a-zA-Z][\w-]{6,56}", branch, re.ASCII):
                return "marker", branch, "", False, None
            if re.fullmatch(r"(?:script|body|main|section|img|div|span|html)\[data-[a-z][a-z0-9-]{5,48}\]", branch) and not PRIVATE.search(branch):
                return "marker", branch, "", False, None
            node = RESOURCE.fullmatch(branch)
            if node and (node[1], node[2]) in {("link","href"), ("script","src")}:
                path = node[3]
                if path.startswith("/wp-content/"):
                    return wp_path(path, "style" if node[1] == "link" else "script")
    if field == "scriptSrc":
        if literal.startswith("/wp-content/"):
            return wp_path(literal, "script")
        if not version:
            for pre in ("https?://", "https://", "http://", "(?:https?:)?//"):
                if literal.startswith(pre):
                    address = domain(literal[len(pre):])
                    if address:
                        return "script", *address, False, None
            for pre in ("(?:^|/)", "/"):
                if literal.startswith(pre):
                    filename = literal[len(pre):].removesuffix(r"(?:\?|$)")
                    if re.fullmatch(r"[A-Za-z][\w-]{6,55}(?:\.min)?\.js", filename, re.ASCII):
                        return "file", filename, "", False, None
    return None


def wp_path(path, kind):
    # A slug and optional literal filename are separate from any cache query.
    asset = re.fullmatch(r"/wp-content/(plugins|themes)/([a-z0-9_-]{3,64})/([a-zA-Z0-9_./-]*)", path.split(r"\?", 1)[0].removesuffix("(?:"))
    if not asset or ".." in path:
        return None
    folder, slug, suffix = asset.groups()
    return kind+"WP", folder+"/"+slug, suffix, False, None


def implications(record):
    targets = []
    for raw in record.get("implies", []):
        name, *tags = raw.split(SEPARATOR)
        if len(tags)>1 or (tags and not re.fullmatch(r"confidence:(?:100|[1-9]?[0-9])|version:[0-9.]{1,19}", tags[0])):
            raise ValueError("invalid implication metadata")
        # Never promote an upstream version or confidence to page evidence.
        if name not in targets:
            targets.append(name)
    return targets


def expand(rows, collisions, original, schema=3):
    directory, additions = {}, defaultdict(list)
    for name, record in rows.items():
        seen, skipped = set(), Counter()
        deps = [[v.split(SEPARATOR)[0] for v in record.get(k, [])] for k in ("requires", "excludes")]
        gated = name in collisions or any(deps) or record.get("requiresCategory")
        for field, key, raw in conditions(record):
            rule, reason = translate(field, key, raw)
            if rule and rule[0] == "script" and rule[1].endswith(".js"):
                rule, reason = None, "filename"
            if not rule:
                rule = extra(field, key, raw)
                if not rule and schema == 3:
                    rule = additional(field, key, raw)
            elif not gated:
                if rule in seen:
                    skipped["duplicate"] += 1
                seen.add(rule)
                continue
            if not rule or rule in seen:
                skipped["duplicate" if rule else reason] += 1
                continue
            seen.add(rule)
            signal, literal, path, version, confidence = rule
            additions[signal + ":" + literal].append([name, path, version, confidence])
        directory[name] = [record["cats"], deps[0], record.get("requiresCategory", []),
                           deps[1], len(seen), dict(skipped)]
    result = {**original, "schema": schema, "directory": directory, "extra": additions}
    if schema == 3:
        result["related"] = {n: implications(r) for n,r in rows.items() if r.get("implies")}
    return result
