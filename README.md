# SoulMaps

SoulMaps punya aplikasi Android untuk berbagi lokasi dengan anggota lingkaran. Folder `web/` berisi **dashboard showcase untuk portofolio**. Web memakai data fiktif dan tidak membuka akun, lokasi pribadi, atau Supabase.

## Buka dashboard showcase

1. Jalankan `npm install` di folder `web/` jika dependensinya belum terpasang.
2. Dari folder project, jalankan `npm start`, lalu buka alamat yang muncul di terminal (biasanya `http://127.0.0.1:5173/`).
3. Gunakan menu Lingkaran, Rute, Tempat, dan Aktivitas untuk mencoba dashboard. Semua data pada halaman ini adalah contoh.

`npm run build:web` menghasilkan situs statis di `web/dist/` untuk di-host. Peta memakai tile OpenStreetMap sehingga perlu koneksi internet untuk menampilkan jalan.

## Aplikasi Android

Aplikasi Expo untuk berbagi lokasi dengan anggota grup yang ikut secara sukarela dapat dijalankan dengan `npm run mobile:start` setelah mengisi `.env` dan memakai Node 22.13 atau lebih baru.

## Lihat aplikasi Android tanpa akun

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
   Jalankan juga `supabase/push-service-access.sql` di SQL Editor. Ini memberi `service_role` izin baca minimum untuk tabel yang dipakai function; tanpa grant ini log push dapat menunjukkan kode `42501`.
4. Jalankan ulang `supabase/couple-features.sql` agar SOS bisa menyimpan koordinat. Di Supabase Database Webhooks, buat webhook **INSERT** untuk tabel `public.place_events` dan `public.pings`. Keduanya memanggil Edge Function `push-events` dengan metode POST dan header `x-webhook-secret` yang sama seperti `WEBHOOK_SECRET`. Deploy ulang fungsi setelah mengubah kodenya.
5. Buka development build Kabarin di HP dan aktifkan sakelar **Notifikasi tempat saat aplikasi tertutup**. Gunakan dua akun/perangkat untuk menguji kejadian tiba atau pergi.

Jangan menaruh `EXPO_ACCESS_TOKEN`, `WEBHOOK_SECRET`, atau service role key dalam `.env` aplikasi. Fungsi push memakai secret Supabase di server. Pengiriman push bergantung pada layanan Expo/FCM dan belum memeriksa receipt pengantaran akhir.

SOS di aplikasi memiliki hitung mundur 10 detik yang bisa dibatalkan. Setelah terkirim, anggota grup dapat melihat pesan dan lokasi saat GPS tersedia. Push SOS saat aplikasi tertutup memerlukan webhook `public.pings` di atas dan push aktif pada perangkat penerima. SoulMaps tidak mengirim SMS atau menghubungi layanan darurat.

Efek suara pesan saat aplikasi terbuka memakai klip singkat dari [Mixkit](https://mixkit.co/free-sound-effects/) sesuai [lisensi efek suara gratis Mixkit](https://mixkit.co/license/modal/sfxFree/). Klip telah dikemas dalam pembaruan aplikasi agar bisa diputar tanpa internet dan tanpa modul native tambahan.

Pesan cepat memakai webhook `public.pings`; notifikasi tiba/pergi memakai webhook `public.place_events`. Jika pengirim punya foto profil dan penerima mengaktifkan push, fungsi membuat URL avatar privat yang berlaku 15 menit dan mengirimnya ke Expo Push Service sebagai gambar notifikasi. URL dapat diakses selama masa berlakunya oleh pihak yang memilikinya, termasuk layanan pengiriman notifikasi; jangan gunakan foto yang sangat sensitif sebagai avatar. Tanpa foto atau jika pembuatan URL gagal, notifikasi teks tetap dikirim. Setelah perubahan fungsi, jalankan ulang `supabase functions deploy push-events`. Jika event tampil di Terbaru tetapi tidak ada notifikasi Android, periksa webhook `place_events`, log Edge Function `push-events`, dan pastikan penerima sudah mengaktifkan notifikasi saat aplikasi tertutup di APK. Pengirim event tidak menerima push untuk event miliknya sendiri.

Status perjalanan muncul otomatis ketika lokasi terbaru menunjukkan kecepatan minimal 5 km/jam. Anggota grup melihat waktu mulai dan jarak yang tercatat dari riwayat lokasi; tidak perlu menekan tombol bagikan perjalanan. Pembaruan memerlukan berbagi lokasi aktif, izin latar belakang untuk saat aplikasi ditutup, serta koneksi internet. SoulMaps tidak menebak tujuan atau ETA dari GPS saja.

## Kabar dan perjalanan sementara

Jalankan `supabase/temporary-trips.sql` di SQL Editor pada project yang sudah aktif, lalu deploy ulang Edge Function `push-events`. Webhook INSERT untuk `public.pings` yang sudah dipakai pesan cepat juga mengirim permintaan kabar, check-in, peringatan baterai 15%, dan status perjalanan. Tujuan perjalanan dipilih dari tempat tersimpan; perjalanan selesai otomatis ketika GPS masuk ke radius tempat tersebut. Jika izin lokasi latar belakang tidak aktif, penyelesaian otomatis menunggu aplikasi dibuka dan lokasi diperbarui. Riwayat tempat dan ringkasan harian menggunakan data `place_events` yang sudah ada.

Setelah itu jalankan `supabase/feature-extras.sql` di SQL Editor untuk pilihan notifikasi tiba/pergi per tempat dan pengingat “Belum sampai?”. Script ini membuat dua tabel serta job `pg_cron` yang memeriksa pengingat tiap menit. Gunakan webhook INSERT `public.pings` dan INSERT `public.place_events` yang sudah ada; tidak perlu membuat webhook baru. Deploy ulang Edge Function `push-events` agar notifikasi sistem menghormati pilihan per tempat dan mengenali pengingat. Pusat notifikasi di dalam aplikasi memakai riwayat `pings` dan `place_events` yang sudah ada. Perubahan antarmuka dapat dikirim lewat OTA tanpa memasang APK baru.

## Arah, telepon, dan WhatsApp anggota

Jalankan `supabase/contact-phone.sql` di Supabase SQL Editor. Setiap anggota kemudian mengisi nomor telepon/WhatsApp miliknya di Pengaturan profil. Nomor hanya bisa dibaca oleh anggota yang berbagi grup sesuai kebijakan RLS `profiles`. Di kartu anggota, **Arah** membuka Google Maps menuju lokasi terakhir yang dibagikan, **Telepon** membuka dialer, dan **WhatsApp** membuka chat. Jika nomor atau lokasi belum ada, aplikasi menampilkan penjelasan. Nomor Indonesia `08...` otomatis disimpan dalam format `+62...`.
