"""Keep native public forums; never broadcast private support messages website-wide."""
import frappe
from frappe.website.doctype.discussion_reply.discussion_reply import DiscussionReply


class PrivateSupportReply(DiscussionReply):
    def is_support(self):
        from lms.lms.participant_discussions import private_topic
        return private_topic(frappe.get_doc("Discussion Topic", self.topic))

    def on_update(self):
        if not self.is_support():
            return super().on_update()

    def after_insert(self):
        if not self.is_support():
            return super().after_insert()
        owner = frappe.db.get_value("Discussion Topic", self.topic, "owner")
        frappe.publish_realtime("support_conversation_changed", {"name": self.topic}, user=owner, after_commit=True)

    def after_delete(self):
        if not self.is_support():
            return super().after_delete()
