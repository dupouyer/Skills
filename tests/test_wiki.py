"""Exercise the unmodified skill in a temporary directory with no project adapter."""
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest


SKILL = Path(__file__).resolve().parents[1] / "skills" / "llm-wiki"


class DomainTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.base = Path(folder.name)
        self.domain = self.base / "book"
        self.skill = self.base / "standalone"
        shutil.copytree(SKILL, self.skill)
        self.script = self.skill / "scripts/wiki.py"
        self.index = self.domain / "index.md"
        self.log = self.domain / "log.md"
        self.page = self.domain / "answer.md"

    def cli(self, action, *options, status=0):
        result = subprocess.run([sys.executable, "-I", "-B", "-X", "utf8", self.script,
                                 action, self.domain, *options], capture_output=True, cwd=self.base)
        self.assertEqual(result.returncode, status, result.stderr + result.stdout)
        if result.stdout:
            return json.loads(result.stdout)

    def snapshot(self):
        return self.index.read_bytes(), self.log.read_bytes()

    def test_revise_and_repeat(self):
        self.cli("init")
        self.assertEqual(self.cli("check")["pages"], 0)
        self.cli("init", status=2)
        self.page.write_text("# Cache\n\nFaster on a repeat visit.", encoding="utf-8")
        self.cli("check", status=1)
        first = self.cli("sync", "--note", "check the first visit")
        self.assertEqual(self.cli("check"), first)
        self.assertIn("[Cache](answer.md)", self.index.read_text(encoding="utf-8"))
        before = self.snapshot()
        self.cli("sync", "--note", "no change")
        self.assertEqual(before, self.snapshot())
        with self.page.open("a", encoding="utf-8") as page:
            page.write("\n\nFirst visit inconclusive.")
        self.cli("check", status=1)
        self.assertEqual(before, self.snapshot())
        updated = self.cli("sync", "--note", "different conditions")
        self.assertNotEqual(first["revision"], updated["revision"])
        self.assertTrue(self.log.read_bytes().startswith(before[1].rstrip()))
        self.assertEqual(self.cli("check"), updated)

    def test_validation_precedes_writes(self):
        self.cli("init")
        before = self.snapshot()
        (self.base / "outside.md").write_text("outside", encoding="utf-8")
        for line in ["[link](../outside.md)", "[link](%2e%2e/outside.md)", "[link](missing.md)"]:
            self.page.write_text("# A\n\n" + line, encoding="utf-8")
            self.cli("sync", "--note", "invalid link", status=1)
            self.assertEqual(before, self.snapshot())
        self.page.write_text("no title", encoding="utf-8")
        self.cli("sync", "--note", "invalid title", status=1)
        self.page.write_text("# A\n\n[local](AGENTS.md) [web](https://example.org)", encoding="utf-8")
        api = runpy.run_path(str(self.script))["maintain"]

        def validate(pages):
            self.assertIn("answer.md", pages)
            return ["source unavailable"]

        self.assertIn("source unavailable", api(self.domain, "wait", validate=validate)["issues"])
        self.assertEqual(before, self.snapshot())
        self.cli("sync", "--note", "sources reviewed")

    def test_unowned_index_missing_rules_and_invalid_args(self):
        self.domain = self.skill / "private"
        self.cli("init", status=2)
        self.assertFalse(self.domain.exists())
        self.domain = self.base / "book"
        self.cli("check", status=2)
        self.assertFalse(self.domain.exists())
        self.domain.mkdir()
        self.cli("sync", "--note", "missing rules", status=2)
        (self.domain / "AGENTS.md").write_text("rules", encoding="utf-8")
        self.index.write_text("unmanaged", encoding="utf-8")
        self.cli("sync", "--note", "  ", status=2)
        self.cli("check", "--note", "read only", status=2)
        self.cli("sync", "--note", "unknown index", status=1)
        self.assertEqual(self.index.read_bytes(), b"unmanaged")
        self.assertFalse(self.log.exists())

    def test_nested_pages_with_spaces(self):
        self.cli("init")
        nested = self.domain / "case files"
        nested.mkdir()
        (nested / "case #2.md").write_text("# Experiment\n\nAnother trial.", encoding="utf-8")
        self.page.write_text("# Summary\n\n[case](case%20files/case%20%232.md)", encoding="utf-8")
        self.cli("sync", "--note", "new trial")
        self.assertIn("(case%20files/case%20%232.md)", self.index.read_text(encoding="utf-8"))
        self.assertEqual(self.cli("check")["pages"], 2)


if __name__ == "__main__":
    unittest.main()
