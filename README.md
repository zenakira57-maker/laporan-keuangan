# Laporan Keuangan Bulanan

Aplikasi website sederhana untuk mencatat uang masuk, uang keluar, riwayat transaksi, dan laporan laba rugi bulanan.

## Cara menjalankan

1. Buka file `index.html` di browser.
2. Pilih bulan laporan.
3. Isi transaksi harian.

Data awal sengaja kosong. Semua transaksi tersimpan di browser yang digunakan melalui `localStorage`.

## Fitur

- Input uang masuk dan uang keluar.
- Ringkasan laba rugi bulanan.
- Riwayat transaksi dengan pencarian dan filter jenis transaksi.
- Edit dan hapus transaksi.
- Ekspor CSV yang diamankan dari formula injection.
- Backup data ke JSON dan import ulang dari JSON.
- Panel pemulihan jika data `localStorage` rusak.
- Modal aman untuk hapus semua data dengan konfirmasi kata `HAPUS`.
- Tampilan mobile riwayat transaksi dalam bentuk kartu.

## Struktur file

```text
laporan-keuangan-web/
  index.html
  styles.css
  app.js
  README.md
```
