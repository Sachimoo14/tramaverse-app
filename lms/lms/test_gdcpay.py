import base64
import hashlib
import hmac
from unittest.mock import patch

from frappe.tests import UnitTestCase

from lms.lms import gdcpay


class TestGDCPay(UnitTestCase):
	def test_transaction_signature_uses_snap_canonical_string(self):
		body = '{"amount":{"value":"149000.00","currency":"IDR"}}'
		timestamp = "2026-10-05T12:00:00+07:00"
		path = gdcpay.QR_CREATE_PATH
		body_hash = hashlib.sha256(body.encode()).hexdigest().lower()
		canonical = f"POST:{path}:{body_hash}:{timestamp}"
		expected = base64.b64encode(
			hmac.new(b"test-secret", canonical.encode(), hashlib.sha512).digest()
		).decode()

		with patch.object(gdcpay, "_setting", return_value="test-secret"):
			actual = gdcpay._transaction_signature("POST", path, body, timestamp)

		self.assertEqual(actual, expected)

	def test_only_confirmed_qris_status_is_paid(self):
		self.assertEqual(
			gdcpay._status_from_response(
				"QRIS",
				{"responseCode": "2005100", "latestTransactionStatus": "00"},
			),
			"PAID",
		)
		self.assertEqual(
			gdcpay._status_from_response(
				"QRIS",
				{"responseCode": "2005100", "latestTransactionStatus": "03"},
			),
			"PENDING",
		)

	def test_only_confirmed_va_status_is_paid(self):
		self.assertEqual(
			gdcpay._status_from_response(
				"VA",
				{
					"responseCode": "2002600",
					"virtualAccountData": {"paymentFlagStatus": "00"},
				},
			),
			"PAID",
		)
		self.assertEqual(
			gdcpay._status_from_response(
				"VA",
				{
					"responseCode": "2002600",
					"virtualAccountData": {"paymentFlagStatus": "03"},
				},
			),
			"PENDING",
		)
