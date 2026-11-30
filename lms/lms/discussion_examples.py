"""Idempotent local demonstration conversations requested by the project owner."""
import frappe


def seed(user="peserta.demo@example.com"):
    from lms.lms import participant_discussions as api
    from lms.lms.learning_path import course_path
    admin = "admin.lms.demo@example.com"
    original = frappe.session.user
    result = []
    try:
        frappe.set_user(user)
        courses = frappe.get_all("LMS Enrollment", {"member": user}, pluck="course")
        lesson = next(node["lesson"] for course in courses for node in course_path(course)
                      if node["kind"] == "material" and not node["locked"])
        samples = [
            ("error", "Mesin lab Windows tidak mau menyala", "Saat klik Mulai mesin, loading berhenti di 80% lalu muncul LAB-503. Apa yang perlu saya lakukan?", "Contoh balasan admin: terima kasih atas laporannya. Periksa koneksi lalu coba mulai ulang sesi lab. Jika tetap gagal, kirim screenshot pesan error.", False),
            ("material", "Apa perbedaan ancaman dan risiko pada aset digital?", "Saya memahami aset sebagai sesuatu yang perlu dilindungi. Apa contoh yang membedakan ancaman dengan risiko dalam kasus laptop kerja?", None, False),
            ("feedback", "Tambahkan ilustrasi pada contoh kasus keamanan akun", "Saya menyarankan penambahan diagram alur MFA supaya contoh perlindungan akun lebih mudah dipahami.", "Contoh balasan admin: terima kasih atas sarannya. Masukan ilustrasi MFA sudah dicatat untuk peninjauan materi berikutnya.", False),
            ("material", "Mengapa MFA masih diperlukan jika password sudah unik?", "Apakah password unik saja sudah cukup melindungi akun saat password diketahui orang lain?", "Contoh balasan admin: password unik mengurangi penggunaan ulang kredensial. MFA menambahkan faktor verifikasi sehingga mengetahui password saja belum cukup untuk masuk.", True),
            ("error", "Sertifikat belum bisa diunduh", "Di contoh ini, saya ingin menanyakan cara memeriksa persyaratan sertifikat setelah menyelesaikan kursus.", "Contoh balasan admin: buka Sertifikat Saya dan periksa syarat penyelesaian. Materi, Mini Task, lab, dan kuis yang diwajibkan harus selesai terlebih dahulu.", True),
        ]
        for kind, title, question, answer, closed in samples:
            frappe.set_user(user)
            existing = frappe.get_all("Discussion Topic", {"owner": user, "title": title}, pluck="name")
            name = next((name for name in existing if api.metadata(name).get("demo_example")), None)
            if not name:
                name = api.create(kind, title, question, lesson=lesson,
                    area="Mesin lab" if kind == "error" else "Materi atau video",
                    device="Perangkat contoh" if kind == "error" else "", error_code="LAB-503" if "Windows" in title else "",
                    rating=4 if kind == "feedback" else None)["name"]
                meta = api.metadata(name); meta["demo_example"] = True; api.save_metadata(name, meta)
                if answer:
                    frappe.set_user(admin); api.reply(name, answer)
                if closed:
                    frappe.set_user(user); api.set_closed(name, 1)
            result.append({"name": name, "title": title})
        return {"participant": user, "examples": result}
    finally:
        frappe.set_user(original)


def seed_local_accounts():
    return [seed(user) for user in ("peserta.demo@example.com", "admin@tramaverse.local") if frappe.db.exists("User", user)]
