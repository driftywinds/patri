"""Offline cache and upstream failure cases."""
import unittest
from unittest import mock

from server import app, rail
from server.store import Cache


class FontTest(unittest.TestCase):
    def test_only_successful_save_updates_preview(self):
        cache = Cache("https://example.org", "test", 900)
        cache.ready_or_retry = mock.Mock(return_value=False)
        cache._call = mock.Mock()
        with mock.patch.object(app, "cache", cache), mock.patch.dict(app._font, value="inter"):
            with self.assertRaises(RuntimeError):
                app.set_font("plex")
            cache._call.assert_not_called()
            cache.ready_or_retry.return_value = True
            row = {"data": [{"id": 9, "payload": {"value": "inter"}}]}
            cache._call.side_effect = [RuntimeError("read"), row, RuntimeError("write"), row, {}]
            with self.assertRaises(RuntimeError):
                app.set_font("plex")
            with self.assertLogs("patri.cache", "WARNING"), self.assertRaises(RuntimeError):
                app.set_font("plex")
            self.assertEqual(app._font["value"], "inter")
            app.set_font("plex")
            self.assertEqual(cache._call.call_args.args[:2], ("PATCH", "/9"))
            self.assertEqual(app._font["value"], "plex")


class CacheTest(unittest.TestCase):
    def setUp(self):
        self.cache = Cache("https://example.org", "test", 900)
        self.cache.get = mock.Mock(return_value=None)
        self.cache.put = mock.Mock()
        self.enterContext(mock.patch.object(app, "cache", self.cache))

    def test_misses_checked_under_lock_and_expired_row_reused(self):
        number = "12345"
        miss = {"id": 7, "payload": {"fetched_at": 1}}

        def read(kind, key):
            if kind == "miss":
                self.assertTrue(app._key_lock("train:" + key).locked())
                return miss

        self.cache.get.side_effect = read
        with mock.patch.object(rail, "page", side_effect=LookupError) as page:
            with self.assertRaises(LookupError):
                app.api_train(number)
            self.assertEqual(self.cache.put.call_args.kwargs["row_id"], 7)
            miss["payload"] = self.cache.put.call_args.args[2]
            with self.assertRaises(LookupError):
                app.api_train(number)
            page.assert_called_once_with(number)

    def test_outage_is_not_a_missing_train(self):
        with mock.patch.object(rail, "_call", side_effect=rail.NTESError("offline")):
            with self.assertRaises(rail.NTESError):
                app.api_search("express")
            with self.assertRaises(rail.NTESError):
                app.api_train("12345")
            self.cache.get.return_value = {"payload": self.cache.put.call_args.args[2]}
            self.cache.get.side_effect = lambda kind, key: (
                self.cache.get.return_value if kind == "miss" else None
            )
            with self.assertRaises(RuntimeError):
                app.api_train("12345")

    def test_live_outage_keeps_stale_train(self):
        stale = {"payload": {"fetched_at": 1}}
        self.cache.get.side_effect = lambda kind, key: stale if kind == "live" else None
        with mock.patch.object(rail, "_call", side_effect=rail.NTESError("offline")):
            with self.assertLogs("patri", "WARNING"):
                self.assertEqual(app.api_train("12345"), stale["payload"])
        self.cache.put.assert_not_called()

    def test_empty_schedule_and_failed_schedule_are_distinct(self):
        with mock.patch.object(rail, "_fetch", return_value=None), mock.patch.object(
            rail, "_instances", return_value=[]
        ), mock.patch.object(rail._client, "schedule", side_effect=[{}, rail.NTESError("offline")]):
            with self.assertRaises(LookupError):
                rail.page("12345")
            with self.assertRaises(rail.NTESError):
                rail.page("12345")

    def test_failed_alert_refresh_preserves_previous_rows_until_success(self):
        rows = [{"date": "20-Dec", "type": "Cancelled"}]
        self.cache.get.return_value = {"id": 4, "payload": {"rows": rows}}
        with mock.patch.object(rail._client, "exceptions", side_effect=[
            rail.NTESError("offline"), {"Exceptions": []}
        ]):
            with self.assertLogs("patri", "WARNING"):
                self.assertEqual(app._exceptions("12345"), rows)
            self.cache.put.assert_not_called()
            self.assertEqual(app._exceptions("12345"), [])
        self.assertEqual(self.cache.put.call_args.args[2]["rows"], [])
        self.assertEqual(self.cache.put.call_args.kwargs["row_id"], 4)
