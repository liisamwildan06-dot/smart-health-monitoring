# Smart Health Monitoring Dashboard

Dashboard statis untuk GitHub Pages, dengan Firebase Realtime Database sebagai sumber data.

## File
- `index.html` — struktur dashboard
- `style.css` — desain responsif
- `app.js` — koneksi realtime Firebase dan grafik

## 1. Konfigurasi Firebase Web App
1. Buka Firebase Console: https://console.firebase.google.com/
2. Pilih project `smarthealth-36c0c`.
3. Buka Project settings (ikon roda gigi) > General > Your apps.
4. Jika belum ada Web App, pilih Add app > Web (`</>`).
5. Salin konfigurasi `firebaseConfig`.
6. Buka `app.js`, lalu ganti `ISI_API_KEY_FIREBASE_WEB_APP`, `ISI_MESSAGING_SENDER_ID`, dan `ISI_APP_ID` dengan nilai dari Firebase. Jangan mengubah `databaseURL` jika masih menggunakan database yang sama.

Firebase Web API key bukan password database, tetapi tetap jangan memasukkan service-account key atau kredensial privat ke website.

## 2. Struktur data yang diharapkan
Dashboard membaca node `pengukuran`. Setiap pembacaan perlu memiliki `heart_rate`, `temperature`, dan `timestamp` (Unix timestamp dalam milidetik).

Contoh:
```json
{
  "pengukuran": {
    "-sampleKey": {
      "heart_rate": 78,
      "temperature": 36.5,
      "timestamp": 1760000000000
    }
  }
}
```
ESP32 harus menambahkan record baru ke node `pengukuran` menggunakan push key. Timestamp sebaiknya dibuat oleh ESP32 dengan waktu epoch milidetik yang valid, atau ditentukan sesuai implementasi yang nanti kita susun.

## 3. Aktifkan GitHub Pages
1. Buat repository publik bernama `smart-health-monitoring`.
2. Upload `index.html`, `style.css`, `app.js`, dan `README.md` ke root repository.
3. Buka Settings > Pages.
4. Pada Build and deployment, pilih Deploy from a branch.
5. Pilih branch `main` dan folder `/ (root)`, lalu Save.
6. Tunggu deployment selesai. URL biasanya `https://USERNAME.github.io/smart-health-monitoring/`.

## 4. Keamanan penting
Jangan gunakan aturan Firebase test mode untuk data kesehatan nyata. Sebelum publikasi, atur Authentication dan Security Rules agar pembacaan/penulisan hanya diizinkan sesuai kebutuhan. Jangan menyimpan password Wi-Fi, service-account key, atau secret API di repository publik.

## Catatan integrasi ESP32
Dashboard ini mengharapkan data pada path `pengukuran` dengan nama field `heart_rate`, `temperature`, dan `timestamp`. Kode ESP32 lama yang mengirim ke PHP InfinityFree belum otomatis kompatibel; tahap berikutnya adalah mengubah pengiriman ESP32 ke Firebase REST API.
