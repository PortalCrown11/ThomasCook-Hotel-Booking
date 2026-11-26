package com.thomascook.backend;

import com.thomascook.backend.entity.Hotel;
import com.thomascook.backend.entity.RoomType;
import com.thomascook.backend.repository.HotelRepository;
import com.thomascook.backend.repository.RoomTypeRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initializeHotels(
            HotelRepository hotelRepository,
            RoomTypeRepository roomTypeRepository) {

        return args -> {

            // Create sample hotels only if the hotel table is empty.
            if (hotelRepository.count() == 0) {

                hotelRepository.save(new Hotel(
                        "The Grand Palace",
                        "Mumbai",
                        "A luxurious hotel in the heart of Mumbai.",
                        "WiFi, Swimming Pool, Restaurant, Gym"
                ));

                hotelRepository.save(new Hotel(
                        "Ocean View Resort",
                        "Goa",
                        "A relaxing beachfront resort with beautiful sea views.",
                        "WiFi, Beach Access, Swimming Pool, Restaurant"
                ));

                hotelRepository.save(new Hotel(
                        "Mountain Retreat",
                        "Manali",
                        "A peaceful mountain resort surrounded by nature.",
                        "WiFi, Mountain View, Restaurant, Parking"
                ));

                hotelRepository.save(new Hotel(
                        "Royal Heritage Hotel",
                        "Jaipur",
                        "A heritage hotel inspired by traditional Rajasthani architecture.",
                        "WiFi, Restaurant, Spa, Cultural Tours"
                ));

                hotelRepository.save(new Hotel(
                        "City Comfort Inn",
                        "Pune",
                        "A comfortable hotel suitable for business and leisure travelers.",
                        "WiFi, Restaurant, Gym, Parking"
                ));
            }

            // Add sample room types to hotels that do not have room types yet.
            // This also supports hotels added manually to the database.
            List<Hotel> hotels = hotelRepository.findAll();

            for (Hotel hotel : hotels) {

                if (roomTypeRepository.findByHotelId(hotel.getId()).isEmpty()) {

                    BigDecimal basePrice = hotel.getPricePerNight();

                    if (basePrice == null || basePrice.signum() <= 0) {
                        basePrice = new BigDecimal("5000.00");
                    }

                    createRoomType(
                            roomTypeRepository,
                            hotel,
                            "Deluxe Room",
                            "A comfortable room with modern furnishings, ideal for a relaxing stay.",
                            "1 King Bed",
                            28,
                            2,
                            basePrice,
                            8,
                            "https://images.unsplash.com/photo-1611892440504-42a792e24d32",
                            "WiFi, Air Conditioning, Smart TV, Work Desk, Private Bathroom"
                    );

                    createRoomType(
                            roomTypeRepository,
                            hotel,
                            "Premium Room",
                            "A spacious room with upgraded furnishings and additional comfort.",
                            "1 King Bed",
                            36,
                            3,
                            basePrice.multiply(new BigDecimal("1.35")),
                            5,
                            "https://images.unsplash.com/photo-1590490360182-c33d57733427",
                            "WiFi, Air Conditioning, Smart TV, Mini Fridge, Work Desk, City View"
                    );

                    createRoomType(
                            roomTypeRepository,
                            hotel,
                            "Family Suite",
                            "A larger suite with separate sitting space, suitable for families or small groups.",
                            "1 King Bed and 1 Sofa Bed",
                            52,
                            4,
                            basePrice.multiply(new BigDecimal("1.80")),
                            3,
                            "https://images.unsplash.com/photo-1578683010236-d716f9a3f461",
                            "WiFi, Air Conditioning, Smart TV, Sitting Area, Mini Fridge, Private Bathroom"
                    );
                }
            }
        };
    }

    private void createRoomType(
            RoomTypeRepository roomTypeRepository,
            Hotel hotel,
            String name,
            String description,
            String bedType,
            Integer roomSizeSqm,
            Integer maxGuests,
            BigDecimal pricePerNight,
            Integer totalRooms,
            String imageUrl,
            String amenities) {

        RoomType roomType = new RoomType();

        roomType.setHotel(hotel);
        roomType.setName(name);
        roomType.setDescription(description);
        roomType.setBedType(bedType);
        roomType.setRoomSizeSqm(roomSizeSqm);
        roomType.setMaxGuests(maxGuests);
        roomType.setPricePerNight(pricePerNight);
        roomType.setTotalRooms(totalRooms);
        roomType.setImageUrl(imageUrl);
        roomType.setAmenities(amenities);

        roomTypeRepository.save(roomType);
    }
}