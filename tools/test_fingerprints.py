"""Synthetic fixtures only. Run with python3 -B tools/test_fingerprints.py."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

import fingerprints as fp


class ConverterTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.src = self.root / "technologies/nested/a.json"
        self.src.parent.mkdir(parents=True)
        self.groups = {"3": {"name": "Group"}}
        self.cats = {"1": {"name": "Category", "groups": [3], "priority": 5}}
        self.write(self.root / "groups.json", self.groups)
        self.write(self.root / "categories.json", self.cats)
        self.write(self.src, {"Example": {"cats": [1]}})

    @staticmethod
    def write(path, data):
        path.write_bytes(fp.encode(data))

    def units(self):
        return dict(fp.batches(*fp.load(self.root)))

    def single(self, **fields):
        self.write(self.src, {"Example": {"cats": [1], **fields}})
        return self.units()["technologies/nested/a.json/1"]

    def test_invalid(self):
        for raw in ["{", '{"a":{},"a":{}}', "[]", '{"bad":1}']:
            self.src.write_text(raw)
            with self.assertRaises(ValueError):
                self.units()
        for bad in [dict(cats=[2]), dict(cats=[True]), dict(requires=["Missing"]),
                    dict(requiresCategory=[2]), dict(implies=["Missing"]), dict(js={"x": 1}),
                    dict(dom={"a": {"unknown": 42}}), dict(scriptSrc="a"), dict(unknown=[])]:
            with self.assertRaises(ValueError):
                self.single(**bad)
        self.single()
        self.write(self.root / "groups.json", {"4": {"name": "Other"}})
        with self.assertRaisesRegex(ValueError, "groups"):
            self.units()

    def test_duplicates(self):
        other = self.root / "technologies/a.json"
        self.write(other, {"Example": {"cats": [1]}})
        with self.assertRaisesRegex(ValueError, "duplicate technology"):
            self.units()
        self.write(other, {"EXAMPLE": {"cats": [1], "js": {"React": ""}}})
        self.assertEqual(self.units()["technologies/a.json/1"]["skipped"], {"collision": 1})

    def test_literal_index(self):
        script = r"cdn\.example\.test/lib\.js\;confidence:75"
        result = self.single(scriptSrc=[script, script], dom=["[data-example]"],
                             js={"React": "", "private.token": ""},
                             meta={"generator": r"^Example\s([\d.]+)$\;version:\1"})
        self.assertEqual(result["products"], {"Example": [[1], [3]]})
        self.assertEqual(result["rules"], 6)
        self.assertEqual(result["kept"], 4)
        self.assertEqual(result["skipped"], {"duplicate": 1, "unsupported:js": 1})
        self.assertEqual(result["index"]["script:cdn.example.test"], [["Example", "/lib.js", False, 75]])
        self.assertEqual(result["index"]["generator:example"], [["Example", "", True, None]])
        self.assertNotIn(b"private", fp.encode(result))

    def test_unsupported_and_unsafe(self):
        value = self.single(certIssuer="secret", cookies={"id": ""}, headers={"Server": ""},
                            dns={"TXT": ["secret"]}, probe={"/": "secret"}, url=["secret"],
                            dom={"a": {"text": "secret", "attributes": {"src": "secret"}}},
                            meta={"generator": r"(.*)\;version:\1"},
                            scriptSrc=["(a+)+$", "[", "x"*100000, "x.test/a?id=secret",
                                       "https://user:pass@x.test", r"x.test\;confidence:101"])
        self.assertEqual(value["rules"], 15)
        self.assertEqual(value["kept"], 0)
        self.assertNotIn(b"secret", fp.encode(value))
        self.assertEqual(value["skipped"]["unsupported:certIssuer"], 1)
        self.assertEqual(value["skipped"]["length"], 1)
        self.assertIsNone(fp.translate("dom", "", "body:has(*)")[0])

    def test_links(self):
        result = self.single(requiresCategory=[1], scriptSrc=["cdn.example.test"])
        self.assertEqual(result["skipped"], {"dependency": 1})
        self.assertEqual(self.single(implies=["Example"])["products"], {})

    def test_single_unit_and_order(self):
        rows = {f"T{i:03}": {"cats": [1]} for i in reversed(range(351))}
        rows["T350"]["scriptSrc"] = ["last.example.test"]
        self.write(self.src, rows)
        units = self.units()
        self.assertEqual(list(units)[:2], ["groups.json/3", "categories.json/1"])
        self.assertEqual(len(units), 4)
        key = "technologies/nested/a.json/2"
        expected = units[key]
        self.assertEqual(expected["records"], 1)
        self.assertIn("T350", expected["products"])
        self.assertEqual(len(expected["sha256"]), 64)
        command = [sys.executable, "-B", fp.__file__, str(self.root), "--emit"]
        self.assertEqual(subprocess.check_output(command + [key]), fp.encode(expected))
        failed = subprocess.run(command + ["../escape"], capture_output=True)
        self.assertNotEqual(failed.returncode, 0)
        self.assertEqual(failed.stdout, b"")


if __name__ == "__main__":
    unittest.main()
