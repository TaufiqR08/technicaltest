-- Script untuk setup database MySQL
-- Jalankan perintah ini di MySQL Command Line atau phpMyAdmin

-- 1. Buat database
CREATE DATABASE IF NOT EXISTS menu_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. Gunakan database
USE menu_system;

-- 3. Buat user (opsional - jika ingin user khusus)
-- CREATE USER 'menu_user'@'localhost' IDENTIFIED BY 'password123';
-- GRANT ALL PRIVILEGES ON menu_system.* TO 'menu_user'@'localhost';
-- FLUSH PRIVILEGES;

-- 4. Database sudah siap, TypeORM akan otomatis membuat tabel saat aplikasi dijalankan
SELECT 'Database menu_system berhasil dibuat!' as status;