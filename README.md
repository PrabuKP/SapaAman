# Lentera - Aplikasi Keamanan Perempuan

Lentera adalah prototipe aplikasi keselamatan perempuan berbasis web (mobile-first) yang dirancang untuk kondisi darurat. Aplikasi ini memanfaatkan ekosistem statis Netlify untuk hosting frontend, Netlify Functions untuk pemrosesan API serverless, dan Netlify Blobs untuk penyimpanan koordinat GPS dan kontak tepercaya secara aman tanpa membutuhkan database eksternal.

## Fitur Utama
1. **Berbagi Lokasi Real-Time**: Memperoleh koordinat GPS langsung dan mengunggahnya ke Netlify Blobs dengan interval polling tiap 10 detik.
2. **Lihat Lokasi Publik**: Tautan pemantauan `/index.html?id=<shareId>` yang menampilkan pergerakan pengguna di peta OpenStreetMap secara langsung.
3. **Pemicu SOS Instan**: Tombol SOS besar di area jangkauan satu tangan (zona jempol) yang memicu pembuatan link lokasi, membuka WhatsApp darurat ke kontak tepercaya, dan menampilkan nomor bantuan cepat.
4. **Kontak Tepercaya**: Sinkronisasi daftar kontak keluarga tepercaya ke Netlify Blobs menggunakan identitas anonim unik per browser.
5. **Navigasi Rute Aman**: Akses instan navigasi Google Maps untuk menuju ke kantor polisi terdekat atau rumah sakit terdekat.

---

## Cara Mendeploy ke Netlify

### Metode A: Menghubungkan Repositori (Rekomendasi)
1. Buat repositori baru di GitHub/GitLab dan unggah seluruh kode sumber ini.
2. Masuk ke dashboard [Netlify](https://app.netlify.com/).
3. Klik **Add new site** > **Import an existing project**.
4. Pilih penyedia Git Anda dan pilih repositori proyek ini.
5. Netlify akan otomatis membaca konfigurasi `netlify.toml` Anda:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
6. Klik **Deploy site**.

### Metode B: Drag & Drop (Unggah Manual)
1. Jalankan perintah kompilasi lokal:
   ```bash
   npm run build
   ```
2. Ini akan menghasilkan folder `dist/` berisi file statis dan aset Anda.
3. Buka dashboard [Netlify](https://app.netlify.com/).
4. Navigasikan ke bagian **Sites** lalu gulir ke bawah ke area **"Drag and drop your site folder here"**.
5. Tarik dan letakkan folder `dist/` ke area tersebut.
6. Unggah folder Netlify Functions secara terpisah melalui CLI atau rekomendasikan menggunakan repositori Git agar fungsi `/netlify/functions` dapat dikompilasi secara otomatis oleh serverless builder Netlify.

---

## Cara Mengaktifkan Netlify Blobs

Netlify Blobs adalah fitur bawaan Netlify untuk menyimpan data key-value bervolume tinggi dengan latensi sangat rendah.

1. Netlify Blobs **otomatis aktif** di lingkungan produksi Netlify saat aplikasi Anda memanggil `@netlify/blobs`.
2. Untuk memastikan integrasi berjalan lancar di tingkat organisasi Netlify:
   - Masuk ke dashboard Netlify Anda.
   - Pergi ke tab **Site configuration** > **Blobs**.
   - Pastikan fitur Blobs diizinkan (pada paket gratis/Starter, fitur ini sudah aktif secara default dengan batas gratis yang melimpah).
3. Saat dijalankan secara lokal dengan Netlify CLI (`netlify dev`), Blobs akan disimulasikan secara lokal di folder `.netlify/blobs` tanpa membutuhkan token khusus.
