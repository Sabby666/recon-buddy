import unittest
import expanded as e
from fingerprints import convert


class ExpandedTests(unittest.TestCase):
    def test_literals(self):
        self.assertEqual(e.extra("dom", "", "img[src*='.example.test/']")[:3], ("image",".example.test","/"))
        self.assertEqual(e.extra("scriptSrc", "", r"\.example\.test/")[:3], ("script",".example.test","/"))
        self.assertEqual(e.extra("scriptSrc", "", "library.min.js")[0], "file")
        self.assertEqual(e.extra("js", "MyExample.version", r"^(.+)$\;version:\1")[0], "numeric")
        self.assertEqual(e.extra("meta", "generator", r"^WordPress(?: ([\d.]+))?\;version:\1")[0], "optional")
        self.assertEqual(e.extra("scriptSrc", "", r"/npm/example@([\d.]+)/\;version:\1")[0], "package")

    def test_rejections(self):
        for k in ("document.cookie", "example.password", "example.apiKey", "constructor",
                  "example.__proto__", "window", "test123.prototype", "example.sessionId", "x"*1024):
            self.assertIsNone(e.extra("js", k, ""))
        for v in ("//x.test/?q=1", "(a+)+$", "https://a@x.test", "x"*4096):
            self.assertIsNone(e.extra("scriptSrc", "", v))
        self.assertIsNone(e.extra("dom", "", "img[src*='x.test'] > span"))
        self.assertIsNone(e.extra("js", "Example.version", r"(.+)\;version:\2"))

    def test_safe_forms(self):
        self.assertEqual(e.additional("meta", "generator", r"^AptusShop\.pl$")[1],"aptusshop.pl")
        self.assertEqual(e.additional("dom", "", "script#yoast-schema-graph")[0],"marker")
        self.assertEqual(e.additional("dom", "", "link[href*='/wp-content/plugins/demo/']")[:2],
                         ("styleWP","plugins/demo"))
        self.assertIsNone(e.additional("dom", "", "div.x:has(body)"))
        self.assertIsNone(e.additional("scriptSrc", "", "/wp-content/plugins/demo/../private"))
        self.assertEqual(e.implications({"implies":[r"Demo\;version:1",r"Demo\;confidence:75"]}),["Demo"])
        with self.assertRaises(ValueError):
            e.implications({"implies":[r"Demo\;version:guess"]})

    def test_complete(self):
        rows = {"Only headers":{"cats":[1],"headers":{"Test":"secret"}},
                "Plugin":{"cats":[1],"requires":["Only headers"],"js":{"PluginName":""}},
                "No rules":{"cats":[1]}}
        legacy = convert(rows,set(),{"1":{"groups":[2]}})
        result = e.expand(rows,set(),legacy)
        self.assertEqual(set(result["directory"]),set(rows))
        self.assertNotIn("secret",str(result))
        self.assertEqual(result["directory"]["Plugin"][1],["Only headers"])
        self.assertEqual(result["directory"]["Plugin"][4],1)
        self.assertEqual(result["directory"]["No rules"][4],0)
        self.assertEqual(result["directory"]["Only headers"][5],{"unsupported:headers":1})


if __name__ == "__main__":
    unittest.main()
