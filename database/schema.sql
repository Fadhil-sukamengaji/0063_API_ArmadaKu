CREATE DATABASE IF NOT EXISTS db_armadaku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_armadaku;

-- 1. Tabel Users
CREATE TABLE IF NOT EXISTS Users (
    id INT(11) NOT NULL AUTO_INCREMENT,
    nama_lengkap VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    no_telepon VARCHAR(20) NOT NULL,
    role ENUM('ADMIN', 'DRIVER') NOT NULL DEFAULT 'DRIVER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB;

-- 2. Tabel Buses
CREATE TABLE IF NOT EXISTS Buses (
    id INT(11) NOT NULL AUTO_INCREMENT,
    nomor_plat VARCHAR(20) NOT NULL UNIQUE,
    merk_karoseri VARCHAR(100) NOT NULL,
    kapasitas_kursi INT(11) NOT NULL,
    status_bus ENUM('Tersedia', 'Beroperasi', 'Servis') NOT NULL DEFAULT 'Tersedia',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB;

-- 3. Tabel Assignments
CREATE TABLE IF NOT EXISTS Assignments (
    id INT(11) NOT NULL AUTO_INCREMENT,
    bus_id INT(11) NOT NULL,
    driver_id INT(11) NOT NULL,
    rute_asal VARCHAR(100) NOT NULL,
    rute_tujuan VARCHAR(100) NOT NULL,
    tanggal_berangkat DATE NOT NULL,
    catatan_tugas TEXT NULL,
    status_tugas ENUM('Terjadwal', 'Berjalan', 'Selesai', 'Dibatalkan') NOT NULL DEFAULT 'Terjadwal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_assignments_bus FOREIGN KEY (bus_id) REFERENCES Buses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_assignments_driver FOREIGN KEY (driver_id) REFERENCES Users(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 4. Tabel MaintenanceLogs
CREATE TABLE IF NOT EXISTS MaintenanceLogs (
    id INT(11) NOT NULL AUTO_INCREMENT,
    bus_id INT(11) NOT NULL,
    tanggal_servis DATE NOT NULL,
    jenis_perawatan VARCHAR(100) NOT NULL,
    keterangan_teknis TEXT NULL,
    odometer_km INT(11) NOT NULL,
    status_servis ENUM('Dijadwalkan', 'Proses', 'Selesai') NOT NULL DEFAULT 'Dijadwalkan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_maintenance_bus FOREIGN KEY (bus_id) REFERENCES Buses(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
