# Kabarin

Kabarin sekarang punya **web app sebagai tampilan utama** di folder `web/`. Aplikasi Expo lama tetap tersedia sebagai prototipe fitur Android yang memerlukan akses lokasi latar belakang.

## Buka web

1. Jalankan `npm install` di folder `web/` jika dependensinya belum terpasang.
2. Dari folder project, jalankan `npm start` lalu buka `http://127.0.0.1:5173/` di browser. Jika port itu terpakai, Vite akan menampilkan alamat pengganti di terminal.
3. Web membuka halaman awal sesuai mockup. Pilih **Mulai sekarang** untuk daftar, **Masuk** untuk login, atau **Lihat dashboard demo** untuk mencoba peta tanpa akun. Isi `.env` di folder utama dengan project URL dan publishable key agar web serta Expo memakai project Supabase yang sama. Tombol **Hubungkan Supabase** di web dapat dipakai untuk mengganti konfigurasi lokal pada browser tersebut.

Web memakai lokasi browser hanya selama tab terbuka. Saat dibungkus menjadi APK nanti, pelacakan latar belakang membutuhkan plugin atau service native tambahan; membungkus halaman saja belum memberi kemampuan itu. `npm run build:web` menghasilkan `web/dist/` untuk dibungkus atau di-host.

Tab web **Circles**, **Driving**, **Safety**, dan **Fitur** tersedia di dashboard. Untuk riwayat lokasi 30 hari dan SOS/kabar aman antaranggota, jalankan `supabase/plus.sql` di SQL Editor setelah migrasi sebelumnya. Driving menghitung perkiraan perjalanan dari titik lokasi yang sempat tercatat; karena web hanya merekam saat tab terbuka, laporan bisa tidak lengkap. SOS tampil bagi anggota grup yang sedang membuka Kabarin dan dapat memberi notifikasi browser jika diizinkan; fitur ini bukan panggilan layanan darurat atau SMS. Kabarin tidak menyediakan deteksi kecelakaan, derek, dispatch darurat, atau perlindungan finansial.

Di web, tombol **Aktifkan notifikasi** meminta izin browser. Saat tab masih terbuka, aktivitas tiba/pergi baru dari anggota lain menampilkan nama anggota dan tempat pada notifikasi browser; aktivitas lama dan aktivitas sendiri tidak memicu notifikasi. Pada prototipe Android, notifikasi lokal saat aplikasi terbuka juga menampilkan detail tersebut jika diaktifkan. Push saat aplikasi tertutup menampilkan nama anggota dan tempat melalui layanan Expo; nama dan tempat tersebut dikirim ke Expo saat notifikasi dikirim.

Di **Pengaturan akun**, pilih **Ganti foto** untuk mengunggah JPG, PNG, atau WebP maksimal 2 MB. Foto tampil di daftar anggota dan penanda peta. Jalankan `supabase/avatars.sql` di SQL Editor setelah `schema.sql` untuk membuat penyimpanan foto privat dan aturan akses anggota grup. Di mode demo, foto hanya tampil sampai halaman dimuat ulang.

## Prototipe Android lama

Versi Expo untuk berbagi lokasi dengan anggota grup yang ikut secara sukarela tetap dapat dijalankan dengan `npm run mobile:start` setelah mengisi `.env` dan memakai Node 22.13 atau lebih baru.

## Lihat prototipe Android tanpa akun

Jalankan `npm run mobile:preview`, lalu buka QR di Expo Go. Jika `.env` Supabase belum diisi, prototipe Android menampilkan data contoh.

## Menjalankan

1. Di project Supabase baru, buka SQL Editor dan jalankan seluruh isi `supabase/setup.sql` **sekali saja**. File itu sudah memuat semua migrasi dalam urutan benar. Saat membuat project, cukup centang **Enable Data API**; akses tabel dan RLS diatur oleh SQL tersebut. Jika pernah mencoba `avatars.sql` atau `api-access.sql` sebelum `schema.sql`, jalankan `setup.sql` ini; jangan ulangi file secara terpisah.
   Untuk edit nama profil, edit/hapus grup, dan perbaikan ganti kode undangan, jalankan juga `supabase/group-management.sql` setelah `setup.sql`. Project yang sudah dibuat cukup menjalankan file baru ini. File tersebut aman dijalankan ulang jika pernah memakai versi sebelumnya.
2. Salin `.env.example` ke `.env`, lalu isi URL dan *publishable key* dari Supabase. Jangan pakai service role key di aplikasi.
3. Gunakan Node.js 22.13 atau lebih baru. Jalankan `npm install`, lalu `npx expo install --fix` agar versi paket sesuai dengan Expo SDK.
4. Buat development build Android untuk menguji lokasi latar belakang. Expo Go hanya bisa menguji mode lokasi saat aplikasi terbuka. Jalankan `npm run mobile:start` untuk membuka aplikasi pada build tersebut.
5. Daftar dua akun di dua HP, buat grup dengan akun pertama, lalu gabung memakai kode pada akun kedua. Tahan titik di peta untuk menyimpan tempat penting; aktivitas tiba/pergi akan muncul saat lokasi melintasi batas area. Ketuk **Lihat rute** pada anggota untuk menampilkan jejak 24 jam terakhir.

Jika Supabase meminta verifikasi email, konfirmasi email masing-masing sebelum masuk. Koneksi internet diperlukan pada kedua HP.

## Batas versi awal

- Pelacakan latar belakang membutuhkan izin lokasi "selalu", development build, serta uji baterai dan keandalan di HP nyata. Jika izin tidak diberikan, aplikasi tetap bisa berbagi lokasi saat terbuka.
- Tempat penting, catatan tiba/pergi, dan rute 24 jam sudah ada di layar grup. Pengguna dapat mengaktifkan notifikasi lokal dengan nama anggota dan tempat saat aplikasi terbuka. Data diperbarui sekitar 15 detik saat aplikasi terbuka.
- Push saat aplikasi tertutup tersedia setelah langkah setup di bawah. Expo menerima token perangkat, nama anggota, dan nama tempat; koordinat tidak dikirim ke Expo.
- Anggota dapat keluar dari grup; data lokasi, riwayat rute, dan catatan tiba/perginya di grup itu ikut terhapus melalui relasi database. Pembuat grup dapat mengganti nama, kode undangan, dan menghapus grup setelah konfirmasi. Penghapusan grup menghapus semua data grup secara permanen.
- Riwayat rute menyimpan maksimal satu titik per menit jika posisi tidak berpindah 50 m. Hanya 24 jam terakhir yang dapat dibaca anggota; titik lama dibersihkan saat ada lokasi baru di grup. Mematikan berbagi menghapus riwayat milik pengguna dari grup, jika server dapat dihubungi.
- Android dapat menghentikan pelacakan jika aplikasi ditutup paksa. Lokasi terakhir tetap terlihat dengan waktu pembaruan agar statusnya tidak disalahartikan. Mematikan sakelar menghentikan pelacakan dan mencoba menghapus lokasi dari grup; jika sedang offline, aplikasi akan memberi tahu bahwa penghapusan di server gagal.

## Mengaktifkan push

1. Jalankan `npx expo install --fix`, lalu `npx eas-cli init` untuk membuat Expo project ID. Siapkan kredensial FCM V1 Android di Expo/EAS dan buat development build Android. Push jarak jauh tidak bekerja di Expo Go.
2. Buat **Expo access token**, aktifkan **Enhanced Security for Push Notifications**, lalu simpan token itu sebagai secret `EXPO_ACCESS_TOKEN` pada Supabase Edge Functions.
3. Buat secret acak yang panjang, simpan sebagai `WEBHOOK_SECRET` di Supabase Edge Functions. Deploy `supabase/functions/push-events` dengan `supabase functions deploy push-events`; `supabase/config.toml` menonaktifkan JWT bawaan hanya untuk fungsi ini, yang memeriksa header rahasia sendiri.
4. Jalankan ulang `supabase/couple-features.sql` agar SOS bisa menyimpan koordinat. Di Supabase Database Webhooks, buat webhook **INSERT** untuk tabel `public.place_events` dan `public.pings`. Keduanya memanggil Edge Function `push-events` dengan metode POST dan header `x-webhook-secret` yang sama seperti `WEBHOOK_SECRET`. Deploy ulang fungsi setelah mengubah kodenya.
5. Buka development build Kabarin di HP dan aktifkan sakelar **Notifikasi tempat saat aplikasi tertutup**. Gunakan dua akun/perangkat untuk menguji kejadian tiba atau pergi.

Jangan menaruh `EXPO_ACCESS_TOKEN`, `WEBHOOK_SECRET`, atau service role key dalam `.env` aplikasi. Fungsi push memakai secret Supabase di server. Pengiriman push bergantung pada layanan Expo/FCM dan belum memeriksa receipt pengantaran akhir.

SOS di aplikasi memiliki hitung mundur 10 detik yang bisa dibatalkan. Setelah terkirim, anggota grup dapat melihat pesan dan lokasi saat GPS tersedia. Push SOS saat aplikasi tertutup memerlukan webhook `public.pings` di atas dan push aktif pada perangkat penerima. SoulMaps tidak mengirim SMS atau menghubungi layanan darurat.

Pesan cepat juga memakai webhook `public.pings`. Jika pengirim punya foto profil dan penerima mengaktifkan push, fungsi membuat URL avatar privat yang berlaku 15 menit dan mengirimnya ke Expo Push Service sebagai gambar notifikasi Android. URL dapat diakses selama masa berlakunya oleh pihak yang memilikinya, termasuk layanan pengiriman notifikasi; jangan gunakan foto yang sangat sensitif sebagai avatar. Tanpa foto atau jika pembuatan URL gagal, notifikasi teks tetap dikirim. Setelah perubahan fungsi, jalankan ulang `supabase functions deploy push-events`.

Status perjalanan muncul otomatis ketika lokasi terbaru menunjukkan kecepatan minimal 5 km/jam. Anggota grup melihat waktu mulai dan jarak yang tercatat dari riwayat lokasi; tidak perlu menekan tombol bagikan perjalanan. Pembaruan memerlukan berbagi lokasi aktif, izin latar belakang untuk saat aplikasi ditutup, serta koneksi internet. SoulMaps tidak menebak tujuan atau ETA dari GPS saja.

## Arah, telepon, dan WhatsApp anggota

Jalankan `supabase/contact-phone.sql` di Supabase SQL Editor. Setiap anggota kemudian mengisi nomor telepon/WhatsApp miliknya di Pengaturan profil. Nomor hanya bisa dibaca oleh anggota yang berbagi grup sesuai kebijakan RLS `profiles`. Di kartu anggota, **Arah** membuka Google Maps menuju lokasi terakhir yang dibagikan, **Telepon** membuka dialer, dan **WhatsApp** membuka chat. Jika nomor atau lokasi belum ada, aplikasi menampilkan penjelasan. Nomor Indonesia `08...` otomatis disimpan dalam format `+62...`.
