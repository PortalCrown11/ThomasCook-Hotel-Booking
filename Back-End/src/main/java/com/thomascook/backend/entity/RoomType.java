package com.thomascook.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "room_types")
public class RoomType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    @Column(nullable = false)
    private String name;

    @Column(length = 2000)
    private String description;

    @Column(name = "bed_type")
    private String bedType;

    @Column(name = "room_size_sqm")
    private Integer roomSizeSqm;

    @Column(name = "max_guests", nullable = false)
    private Integer maxGuests = 2;

    @Column(name = "price_per_night", nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerNight;

    @Column(name = "total_rooms", nullable = false)
    private Integer totalRooms = 1;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(length = 2000)
    private String amenities;

    public RoomType() {
    }

    public Long getId() {
        return id;
    }

    public Hotel getHotel() {
        return hotel;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getBedType() {
        return bedType;
    }

    public Integer getRoomSizeSqm() {
        return roomSizeSqm;
    }

    public Integer getMaxGuests() {
        return maxGuests;
    }

    public BigDecimal getPricePerNight() {
        return pricePerNight;
    }

    public Integer getTotalRooms() {
        return totalRooms;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getAmenities() {
        return amenities;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public void setHotel(Hotel hotel) {
        this.hotel = hotel;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setBedType(String bedType) {
        this.bedType = bedType;
    }

    public void setRoomSizeSqm(Integer roomSizeSqm) {
        this.roomSizeSqm = roomSizeSqm;
    }

    public void setMaxGuests(Integer maxGuests) {
        this.maxGuests = maxGuests;
    }

    public void setPricePerNight(BigDecimal pricePerNight) {
        this.pricePerNight = pricePerNight;
    }

    public void setTotalRooms(Integer totalRooms) {
        this.totalRooms = totalRooms;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public void setAmenities(String amenities) {
        this.amenities = amenities;
    }
}