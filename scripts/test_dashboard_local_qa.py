"""
Unit tests for dashboard_local_qa.py

Covers the summarize_console function which is the only pure-logic
function in the script (the rest requires a live Playwright browser).

Playwright is mocked out of sys.modules before import so these tests
run without requiring a browser installation.
"""
from __future__ import annotations

import sys
import types
import unittest

# ---------------------------------------------------------------------------
# Stub out playwright before importing the module under test so that the
# tests run in environments where Playwright is not installed.
# ---------------------------------------------------------------------------
_playwright_stub = types.ModuleType("playwright")
_sync_api_stub = types.ModuleType("playwright.sync_api")
_sync_api_stub.sync_playwright = None  # type: ignore[attr-defined]
sys.modules.setdefault("playwright", _playwright_stub)
sys.modules.setdefault("playwright.sync_api", _sync_api_stub)

from dashboard_local_qa import summarize_console  # noqa: E402


class TestSummarizeConsole(unittest.TestCase):
    def test_empty_messages_returns_all_zero_counts(self):
        result = summarize_console([])
        self.assertEqual(result, {"error": 0, "warning": 0, "info": 0})

    def test_single_error_message(self):
        messages = [{"type": "error", "text": "Something broke"}]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 1)
        self.assertEqual(result["warning"], 0)
        self.assertEqual(result["info"], 0)

    def test_single_warning_message(self):
        messages = [{"type": "warning", "text": "Watch out"}]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 0)
        self.assertEqual(result["warning"], 1)
        self.assertEqual(result["info"], 0)

    def test_single_info_message(self):
        messages = [{"type": "info", "text": "Just so you know"}]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 0)
        self.assertEqual(result["warning"], 0)
        self.assertEqual(result["info"], 1)

    def test_multiple_messages_of_same_type(self):
        messages = [
            {"type": "error", "text": "Error one"},
            {"type": "error", "text": "Error two"},
            {"type": "error", "text": "Error three"},
        ]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 3)
        self.assertEqual(result["warning"], 0)
        self.assertEqual(result["info"], 0)

    def test_mixed_message_types(self):
        messages = [
            {"type": "error", "text": "Boom"},
            {"type": "warning", "text": "Heads up"},
            {"type": "info", "text": "FYI"},
            {"type": "warning", "text": "Another warning"},
        ]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 1)
        self.assertEqual(result["warning"], 2)
        self.assertEqual(result["info"], 1)

    def test_unknown_type_is_ignored(self):
        messages = [
            {"type": "debug", "text": "Verbose log"},
            {"type": "verbose", "text": "Very verbose"},
            {"type": "log", "text": "Plain log"},
        ]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 0)
        self.assertEqual(result["warning"], 0)
        self.assertEqual(result["info"], 0)

    def test_mixed_known_and_unknown_types(self):
        messages = [
            {"type": "error", "text": "Real error"},
            {"type": "debug", "text": "Debug noise"},
            {"type": "info", "text": "Real info"},
            {"type": "log", "text": "More noise"},
        ]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 1)
        self.assertEqual(result["warning"], 0)
        self.assertEqual(result["info"], 1)

    def test_return_value_always_has_all_three_keys(self):
        result = summarize_console([])
        self.assertIn("error", result)
        self.assertIn("warning", result)
        self.assertIn("info", result)

    def test_counts_are_independent_for_each_call(self):
        messages_a = [{"type": "error", "text": "err"}]
        messages_b = [{"type": "warning", "text": "warn"}]
        result_a = summarize_console(messages_a)
        result_b = summarize_console(messages_b)
        self.assertEqual(result_a["error"], 1)
        self.assertEqual(result_a["warning"], 0)
        self.assertEqual(result_b["error"], 0)
        self.assertEqual(result_b["warning"], 1)

    def test_large_volume_of_messages(self):
        messages = [{"type": "error", "text": f"err {i}"} for i in range(500)]
        messages += [{"type": "warning", "text": f"warn {i}"} for i in range(200)]
        messages += [{"type": "info", "text": f"info {i}"} for i in range(50)]
        result = summarize_console(messages)
        self.assertEqual(result["error"], 500)
        self.assertEqual(result["warning"], 200)
        self.assertEqual(result["info"], 50)

    def test_does_not_modify_input_list(self):
        messages = [{"type": "error", "text": "err"}]
        original_length = len(messages)
        summarize_console(messages)
        self.assertEqual(len(messages), original_length)


if __name__ == "__main__":
    unittest.main()