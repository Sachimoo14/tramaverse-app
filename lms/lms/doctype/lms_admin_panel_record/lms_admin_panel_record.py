import hashlib
from frappe.model.document import Document

class LMSAdminPanelRecord(Document):
	def autoname(self):
		self.name = hashlib.sha256(self.record_key.encode()).hexdigest()
