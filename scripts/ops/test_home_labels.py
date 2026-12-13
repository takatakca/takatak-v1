"""Offline regression tests for the homepage HTML auditor."""
import io
import runpy
import unittest
from contextlib import redirect_stderr
from pathlib import Path

Page = runpy.run_path(str(Path(__file__).with_name("audit-home-seo.py")))["Page"]


class LabelTargets(unittest.TestCase):
    def check_html(self, html):
        page = Page()
        page.feed(html)
        page.close()
        errors = io.StringIO()
        with redirect_stderr(errors):
            valid = page.valid_label_targets()
        return valid, errors.getvalue()

    def test_forward_and_shared_references(self):
        valid, errors = self.check_html(
            '<section aria-labelledby="a b"><h2 id="a">Services</h2></section>'
            '<p id="b">Details</p><nav aria-labelledby="a"></nav>'
        )
        self.assertTrue(valid)
        self.assertEqual(errors, "")

    def test_missing_services_heading(self):
        valid, errors = self.check_html('<section aria-labelledby="home-services-title"></section>')
        self.assertFalse(valid)
        self.assertIn("home-services-title", errors)

    def test_duplicate_and_missing_targets_are_both_reported(self):
        valid, errors = self.check_html(
            '<h2 id="a">One</h2><h2 id="a">Two</h2><section aria-labelledby="a b"></section>'
        )
        self.assertFalse(valid)
        self.assertIn('["a", "b"]', errors)

    def test_unreferenced_id_is_outside_this_check(self):
        valid, _ = self.check_html('<div id="other"></div>')
        self.assertTrue(valid)


if __name__ == "__main__":
    unittest.main()
