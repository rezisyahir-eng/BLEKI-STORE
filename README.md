# BLEKI STORE

Next.js + Supabase (database, login, foto) + Midtrans (pembayaran).

**Status: kode belum dihubungkan ke layanan asli. Jangan terima pembayaran sebelum semua uji di bawah lolos.**

## Struktur
- `app/` halaman dan API (`api/checkout`, `api/webhook/midtrans`)
- `lib/` koneksi dan komponen
- `supabase/schema.sql` tabel, hak akses, logika pesanan

## 1. Supabase
1. Buat proyek di supabase.com.
2. SQL Editor: tempel seluruh `supabase/schema.sql`, Run.
3. Authentication > URL Configuration: Site URL = alamat website; Redirect URLs tambahkan `ALAMAT/akun` dan `ALAMAT/reset-password`.
4. Authentication > SMTP: pasang SMTP sendiri agar email konfirmasi dan reset password terkirim ke pelanggan.
5. Daftar akun di website, lalu jadikan admin lewat SQL Editor:
   `update profiles set role='admin' where email='EMAILKAMU';`

## 2. Midtrans
1. Daftar di midtrans.com. Mulai dari mode **Sandbox**.
2. Settings > Access Keys: salin Server Key.
3. Settings > Payment > Notification URL: `ALAMAT/api/webhook/midtrans`
4. Aktifkan QRIS, Virtual Account/transfer bank, dan e-wallet.
5. Untuk produksi: selesaikan verifikasi merchant, ganti ke Server Key produksi, set `MIDTRANS_IS_PRODUCTION=true`.

## 3. Variabel lingkungan
Salin `.env.example` menjadi `.env.local`. `SUPABASE_SERVICE_ROLE_KEY` dan `MIDTRANS_SERVER_KEY` RAHASIA: jangan diberi awalan `NEXT_PUBLIC_` dan jangan diunggah ke GitHub.

## 4. Jalankan
```
npm install
npm run dev
```
Tes: `npm test`

## 5. Deploy
1. Unggah folder ke repository GitHub privat.
2. Di vercel.com: Import repository, isi semua variabel lingkungan, Deploy.
3. Beli domain (cek dulu apakah blekistore.com tersedia), tambahkan di Vercel > Domains, ikuti petunjuk DNS.
4. Ubah `NEXT_PUBLIC_SITE_URL`, URL Supabase, dan Notification URL Midtrans ke domain baru, lalu deploy ulang.

Paket gratis Vercel hanya untuk pemakaian non-komersial; untuk toko gunakan paket berbayar atau hosting lain yang mendukung Next.js.

## 6. Uji sebelum jualan (Sandbox)
- [ ] Daftar, konfirmasi email, login, logout, lupa password
- [ ] Admin tambah produk dan unggah foto
- [ ] Akun biasa tidak bisa membuka data admin
- [ ] Checkout, bayar lewat simulator Midtrans, status berubah jadi "dibayar"
- [ ] Biarkan satu pesanan tidak dibayar: status kedaluwarsa dan stok kembali
- [ ] Voucher mengurangi total dan kuotanya terpakai

## Catatan
- Pengiriman produk dilakukan admin: isi pesan/kode di tab Pesanan, lalu ubah status ke "selesai".
- Status "perlu_dicek" = pembayaran masuk setelah pesanan batal; kirim produk manual atau refund.
- Pesanan yang tidak dibayar dibersihkan saat ada checkout berikutnya.
- Jual hanya produk yang kamu berizin menjualnya (voucher/top up dari distributor resmi, karya sendiri). Tambahkan halaman syarat dan kebijakan refund sebelum mengajukan verifikasi Midtrans.
