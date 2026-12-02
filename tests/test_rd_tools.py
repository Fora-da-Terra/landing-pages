import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("rd_tools", Path(__file__).resolve().parents[1] / "scripts/rd_tools.py")
rd = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rd)


class FakeClient:
    def __init__(self, truncate=False):
        self.truncate = truncate
        self.value = None
        self.writes = 0

    def request(self, method, path, payload=None):
        if method == "PATCH":
            self.writes += 1
            self.value = payload["cf_fdt_teste_texto"]
            return {}
        return {"cf_fdt_teste_texto": self.value[:-1] if self.truncate else self.value}


class RDTests(unittest.TestCase):
    def test_env_is_not_executable_and_respects_environment(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / ".env"
            path.write_text('# Comment\nRD_ACCESS_TOKEN="value $literal"\n', encoding="utf-8")
            with patch.dict(rd.os.environ, {}, clear=True):
                self.assertEqual(rd.load_env(path)["RD_ACCESS_TOKEN"], "value $literal")

    def test_roundtrip_includes_unicode_and_newlines(self):
        text = rd.text_of_size("ação\nindústria", 1000)
        self.assertEqual(len(text), 1000)
        self.assertTrue(text.endswith("FIM INTEGRAL DO TEXTO FDT"))
        self.assertTrue(rd.verify_text(FakeClient(), "/platform/contacts/email:test", "cf_fdt_teste_texto", text)["exact_match"])

    def test_silent_truncation_is_a_failure_and_no_write_retries(self):
        client = FakeClient(truncate=True)
        with patch.object(rd.time, "sleep"):
            result = rd.verify_text(client, "/platform/contacts/email:test", "cf_fdt_teste_texto", "ação\ntexto")
        self.assertFalse(result["exact_match"])
        self.assertNotEqual(result["sha256_sent"], result["sha256_received"])
        self.assertEqual(client.writes, 1)

    def test_actual_php_schema_and_payload(self):
        exported = rd.php_export("summary")
        self.assertEqual(exported["characters"], len(exported["summary"]))
        self.assertEqual(len(rd.php_export("fields")), 12)

    def test_live_requires_both_flags(self):
        class Args:
            live = True
            allow_write = False
        with self.assertRaises(ValueError):
            rd.require_live(Args())


if __name__ == "__main__":
    unittest.main()
