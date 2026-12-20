"""Offline cache and upstream failure cases."""
import unittest
from unittest import mock

from server import app, rail
from server.store import Cache


class CacheTest(unittest.TestCase):
    def setUp(self):
        self.cache = Cache("https://example.org", "test", 900)
        self.cache.get = mock.Mock(return_value=None)
        self.cache.put = mock.Mock()
        self.enterContext(mock.patch.object(app, "cache", self.cache))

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
