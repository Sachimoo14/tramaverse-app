# Menjalankan TRAMAVERSE secara lokal

Prasyarat: Docker Desktop aktif dengan Linux containers.

Persiapan pertama kali (file `compose.local.yaml` dan `.env` tidak disimpan di Git):

```powershell
Copy-Item compose.local.example.yaml compose.local.yaml
Copy-Item .env.example .env   # lalu isi MYSQL_ROOT_PASSWORD dan ADMIN_PASSWORD
```

Jalankan dari folder C:\Projects\tramaverse-lms:

```powershell
docker compose -f compose.local.yaml up -d
```

Instalasi pertama mengunduh Frappe dan dependensi, membangun frontend, serta membuat database. Pantau dengan:

```powershell
docker compose -f compose.local.yaml logs -f app
```

Setelah server siap, buka http://localhost:8000.
Login lokal: Administrator dengan password `ADMIN_PASSWORD` dari `.env`.

Hentikan tanpa menghapus data:

```powershell
docker compose -f compose.local.yaml stop
```

Data disimpan di volume Docker khusus proyek tramaverse-local. Port 8000 dan 9002 hanya tersedia di komputer lokal. LMS-APP tetap menggunakan konfigurasi dan databasenya sendiri.