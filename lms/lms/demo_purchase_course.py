"""Explicitly requested local paid course; does not alter existing courses or enroll anyone."""
import frappe
from lms.lms import admin_panel

IDENTIFIER = "demo-pembelian-keamanan-akun-digital"


def create():
    if frappe.local.site != "localhost":
        frappe.throw("Kelas contoh pembelian hanya untuk localhost.")
    previous = frappe.session.user
    try:
        frappe.set_user("Administrator")
        existing = admin_panel.records().get("courses/" + IDENTIFIER)
        if existing:
            name = admin_panel.native_id("courses", IDENTIFIER)
        else:
            categories = frappe.get_all("LMS Category", pluck="name")
            category = next((value for value in categories if value.lower().replace(" ", "") == "cybersecurity"), "Cyber Security")
            model = {
                "title": "Demo Pembelian - Keamanan Akun Digital",
                "description": "<p><strong>Kelas contoh pembelian.</strong> Pelajari cara melindungi akun dengan password unik, MFA, dan pemeriksaan pesan phishing. Kelas terpisah ini digunakan untuk mencoba keranjang, checkout GDCPay, invoice, dan akses belajar setelah pembayaran dikonfirmasi.</p>",
                "category": category, "status": "published", "paid": True,
                "price": 49000, "certificate": False,
                "coverUrl": "/assets/lms/images/course-threat-detector.png",
                "modules": [{"id": IDENTIFIER + "-module", "title": "Melindungi Akun Digital", "published": True, "lessons": [
                    {"id": IDENTIFIER + "-lesson-1", "title": "Password Unik dan MFA", "published": True, "preview": False,
                     "blocks": [{"id": IDENTIFIER + "-body-1", "type": "materi", "title": "Materi Pembelajaran", "content": {"body": "## Tujuan pembelajaran\nKenali dua kontrol utama untuk melindungi akun digital.\n\n- Gunakan password berbeda untuk setiap layanan.\n- Simpan password di pengelola password yang tepercaya.\n- Aktifkan autentikasi multifaktor (MFA).\n- Jangan membagikan kode OTP kepada orang lain.\n\n### Contoh penerapan\nPassword akun email bocor. MFA memberikan lapisan verifikasi tambahan sehingga password saja tidak cukup untuk masuk."}}]},
                    {"id": IDENTIFIER + "-lesson-2", "title": "Mengenali Pesan Phishing", "published": True, "preview": False,
                     "blocks": [{"id": IDENTIFIER + "-body-2", "type": "materi", "title": "Materi Pembelajaran", "content": {"body": "## Periksa sebelum mengeklik\nPesan yang mendesak Anda mengirim kode OTP atau membuka tautan perlu diperiksa melalui kanal resmi.\n\n| Hal yang diperiksa | Tindakan |\n| --- | --- |\n| Alamat pengirim | Cocokkan dengan alamat resmi |\n| Tujuan tautan | Buka layanan melalui alamat yang Anda ketahui |\n| Permintaan data rahasia | Jangan mengirim password atau OTP |\n\n### Ringkasan\nGunakan password unik, aktifkan MFA, dan verifikasi pesan mencurigakan melalui kanal resmi."}}]}
                ]}]
            }
            saved = admin_panel.write_record("courses/" + IDENTIFIER, model)["data"]
            name = saved["_native_name"]
            frappe.db.commit()
        course = frappe.get_doc("LMS Course", name)
        return {"course": name, "title": course.title, "price": course.course_price, "currency": course.currency,
            "published": course.published, "lessons": course.lessons,
            "url": "/lms/courses/" + name, "cart_url": "/lms/keranjang?course=" + name,
            "admin_url": "/lms/user/administrator?section=editor&course=" + IDENTIFIER}
    except Exception:
        frappe.db.rollback()
        raise
    finally:
        frappe.set_user(previous)
