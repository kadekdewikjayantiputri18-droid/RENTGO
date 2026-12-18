CREATE DATABASE IF NOT EXISTS rentgo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rentgo;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nama VARCHAR(120) NOT NULL DEFAULT '',
  hp VARCHAR(30) NOT NULL DEFAULT '',
  sim VARCHAR(30) NOT NULL DEFAULT '',
  kota VARCHAR(80) NOT NULL DEFAULT '',
  role ENUM('user','developer') NOT NULL DEFAULT 'user',
  email_verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS email_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  code_hash CHAR(64) NOT NULL,
  purpose ENUM('verify_email','login') NOT NULL,
  attempts TINYINT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, purpose),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cars (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  tipe ENUM('MPV','City Car','SUV') NOT NULL,
  harga INT NOT NULL,
  kursi TINYINT NOT NULL DEFAULT 5,
  trans ENUM('Manual','Otomatis') NOT NULL,
  status ENUM('Tersedia','Disewa','Servis') NOT NULL DEFAULT 'Tersedia'
);

CREATE TABLE IF NOT EXISTS rentals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(20) NULL UNIQUE,
  user_id INT NOT NULL,
  car_id INT NOT NULL,
  nama VARCHAR(120) NOT NULL,
  hp VARCHAR(30) NOT NULL,
  mulai DATE NOT NULL,
  selesai DATE NOT NULL,
  hari INT NOT NULL,
  layanan ENUM('Lepas kunci','Dengan sopir') NOT NULL DEFAULT 'Lepas kunci',
  kirim ENUM('Ambil di garasi','Antar ke alamat','Antar & jemput') NOT NULL DEFAULT 'Ambil di garasi',
  alamat VARCHAR(255) NULL,
  metode VARCHAR(40) NOT NULL,
  total INT NOT NULL,
  bayar_status ENUM('Menunggu','Lunas') NOT NULL DEFAULT 'Menunggu',
  status ENUM('Aktif','Selesai') NOT NULL DEFAULT 'Aktif',
  kembali_tgl DATE NULL,
  kondisi VARCHAR(30) NULL,
  km_akhir INT NULL,
  catatan VARCHAR(255) NULL,
  denda INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  INDEX (car_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (car_id) REFERENCES cars(id)
);
