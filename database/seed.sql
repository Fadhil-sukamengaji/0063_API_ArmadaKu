USE db_armadaku;

-- Password untuk semua akun demo di bawah ini adalah: Password123!
-- Hash bcrypt untuk "Password123!"
INSERT INTO Users (nama_lengkap, email, password_hash, no_telepon, role) VALUES
('Budi Santoso', 'admin@armadaku.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081234567890', 'ADMIN'),
('Andi Pratama', 'driver1@armadaku.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081298765431', 'DRIVER'),
('Dimas Saputra', 'driver2@armadaku.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', '081298765432', 'DRIVER');

INSERT INTO Buses (nomor_plat, merk_karoseri, kapasitas_kursi, status_bus) VALUES
('AB 7101 YK', 'Hino RK8 - Adiputro Jetbus 3+', 50, 'Tersedia'),
('AB 7102 YK', 'Mercedes-Benz OH 1626 - Laksana SR2', 45, 'Beroperasi'),
('AB 7103 YK', 'Scania K360IB - Adiputro Jetbus 5', 40, 'Tersedia'),
('AB 7104 YK', 'Hino RM280 - Tentrem Avante H8', 48, 'Servis'),
('AB 7105 YK', 'Mercedes-Benz OH 1526 - Morodadi Prima', 52, 'Beroperasi');

INSERT INTO Assignments (bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas, status_tugas) VALUES
(2, 2, 'Yogyakarta (Giwangan)', 'Jakarta (Pulo Gebang)', '2026-12-05', 'Berangkat tepat pukul 16.00 WIB, cek tekanan ban sebelum jalan.', 'Berjalan'),
(5, 3, 'Yogyakarta (Jombor)', 'Surabaya (Purabaya)', '2026-12-05', 'Via Tol Trans Jawa, istirahat di Rest Area Ngawi.', 'Berjalan'),
(1, 2, 'Yogyakarta (Giwangan)', 'Bandung (Cicaheum)', '2026-12-07', 'Unit sudah siap di pool, bawa surat jalan asli.', 'Terjadwal'),
(3, 3, 'Yogyakarta (Jombor)', 'Malang (Arjosari)', '2026-12-03', 'Perjalanan selesai tanpa kendala.', 'Selesai');

INSERT INTO MaintenanceLogs (bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis, odometer_km, status_servis) VALUES
(4, '2026-12-05', 'Perbaikan Sistem Rem & Kompresor AC', 'Penggantian kampas rem belakang dan isi ulang freon AC kabin.', 142500, 'Proses'),
(1, '2026-11-28', 'Ganti Oli Mesin & Filter Solar', 'Servis rutin berkala 15.000 km menggunakan oli sintetik.', 98400, 'Selesai'),
(2, '2026-11-30', 'Spooring, Balancing & Rotasi Ban', 'Pengecekan kelurusan roda depan dan penggantian 2 ban belakang.', 115200, 'Selesai'),
(3, '2026-12-10', 'Servis Berkala & Cek Kelistrikan', 'Jadwal servis rutin sebelum keberangkatan libur akhir tahun.', 64800, 'Dijadwalkan');
