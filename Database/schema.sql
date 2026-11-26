CREATE DATABASE IF NOT EXISTS hotel_booking
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE hotel_booking;

CREATE TABLE IF NOT EXISTS hotels (
  id BIGINT NOT NULL AUTO_INCREMENT,
  amenities VARCHAR(1000) DEFAULT NULL,
  description VARCHAR(2000) DEFAULT NULL,
  location VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  price_per_night DECIMAL(10,2) NOT NULL,
  total_rooms INT NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS room_types (
  id BIGINT NOT NULL AUTO_INCREMENT,
  amenities VARCHAR(2000) DEFAULT NULL,
  bed_type VARCHAR(255) DEFAULT NULL,
  description VARCHAR(2000) DEFAULT NULL,
  image_url VARCHAR(1000) DEFAULT NULL,
  max_guests INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  price_per_night DECIMAL(10,2) NOT NULL,
  room_size_sqm INT DEFAULT NULL,
  total_rooms INT NOT NULL,
  hotel_id BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY FK42cc0t2sr43om89u1loqh7arj (hotel_id),
  CONSTRAINT FK42cc0t2sr43om89u1loqh7arj
    FOREIGN KEY (hotel_id) REFERENCES hotels (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT NOT NULL AUTO_INCREMENT,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INT NOT NULL,
  hotel_id BIGINT NOT NULL,
  booking_reference VARCHAR(255) NOT NULL,
  guest_email VARCHAR(255) NOT NULL,
  guest_name VARCHAR(255) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  status VARCHAR(255) DEFAULT NULL,
  room_type_id BIGINT DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_booking_reference (booking_reference),
  KEY FK7y09f5lun38jnooaw2hch0ke9 (hotel_id),
  KEY FKgxj821at0er9dtw7wtyc05ni1 (room_type_id),
  CONSTRAINT FK7y09f5lun38jnooaw2hch0ke9
    FOREIGN KEY (hotel_id) REFERENCES hotels (id),
  CONSTRAINT FKgxj821at0er9dtw7wtyc05ni1
    FOREIGN KEY (room_type_id) REFERENCES room_types (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT NOT NULL AUTO_INCREMENT,
  created_at DATETIME(6) NOT NULL,
  email VARCHAR(150) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;
