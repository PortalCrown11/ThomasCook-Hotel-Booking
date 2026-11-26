package com.thomascook.backend.config;

import com.thomascook.backend.entity.Hotel;
import com.thomascook.backend.repository.HotelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

@Configuration
public class HotelDataLoader {

    @Bean
    CommandLineRunner loadSampleHotels(HotelRepository hotelRepository) {
        return args -> {
            // Avoid inserting duplicate sample hotels on every startup.
            if (hotelRepository.count() > 0) {
                return;
            }

            hotelRepository.save(new Hotel(
                    "The Grand Palace",
                    "Mumbai",
                    "A comfortable hotel in the heart of Mumbai.",
                    "Free Wi-Fi, Restaurant, Room Service",
                    new BigDecimal("6500.00"),
                    20
            ));

            hotelRepository.save(new Hotel(
                    "Seaside Retreat",
                    "Goa",
                    "A relaxing stay near the beach.",
                    "Swimming Pool, Free Wi-Fi, Breakfast",
                    new BigDecimal("4800.00"),
                    15
            ));

            hotelRepository.save(new Hotel(
                    "Mountain View Resort",
                    "Manali",
                    "A peaceful resort surrounded by mountain views.",
                    "Restaurant, Parking, Mountain View",
                    new BigDecimal("5200.00"),
                    12
            ));

            hotelRepository.save(new Hotel(
                    "City Comfort Inn",
                    "Pune",
                    "A convenient hotel for business and leisure travel.",
                    "Free Wi-Fi, Conference Room, Parking",
                    new BigDecimal("3200.00"),
                    18
            ));

            hotelRepository.save(new Hotel(
                    "Royal Heritage Hotel",
                    "Jaipur",
                    "A heritage-style hotel with traditional hospitality.",
                    "Restaurant, Free Wi-Fi, Room Service",
                    new BigDecimal("5700.00"),
                    10
            ));

            hotelRepository.save(new Hotel(
                    "Lakeview Grand Hotel",
                    "Udaipur",
                    "A relaxing hotel with beautiful views of the lakes.",
                    "Lake View, Swimming Pool, Free Wi-Fi, Restaurant",
                    new BigDecimal("6100.00"),
                    14
            ));
        };
    }
}