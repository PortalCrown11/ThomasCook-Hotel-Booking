import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  DomSanitizer,
  SafeResourceUrl
} from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

export interface Hotel {
  id: number;
  name: string;
  location: string;
  description: string;
  amenities: string;
  pricePerNight: number;
  totalRooms: number;
  availableRooms?: number;
}

interface RoomAvailability {
  totalRooms?: number;
  availableRooms?: number;
  available?: boolean;
  canAccommodateGuests?: boolean;
}

type HotelSortOption =
  | 'recommended'
  | 'price-low-high'
  | 'price-high-low'
  | 'name-a-z';

@Component({
  selector: 'app-hotel-list',
  standalone: true,
  imports: [RouterLink, DecimalPipe, FormsModule],
  templateUrl: './hotel-list.html',
  styleUrl: './hotel-list.css'
})
export class HotelList implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly sanitizer = inject(DomSanitizer);

  private allHotels: Hotel[] = [];

  hotels: Hotel[] = [];
  availableHotelIds: Set<number> | null = null;

  locationSearch = '';
  checkIn = '';
  checkOut = '';

  // Filters and sorting
  maxPrice: number | null = null;
  amenitiesSearch = '';
  sortBy: HotelSortOption = 'recommended';

  loading = true;
  searching = false;
  errorMessage = '';
  searchError = '';

  // Map view
  showMapView = false;

  // Hotel comparison
  readonly maxCompareHotels = 3;
  selectedHotelIds: number[] = [];
  comparisonMessage = '';

  readonly today = this.getToday();

  ngOnInit(): void {
    this.http.get<Hotel[]>('http://localhost:8080/api/hotels').subscribe({
      next: (data: Hotel[]) => {
        this.allHotels = data;
        this.hotels = data;
        this.loading = false;
        this.cdr.detectChanges();

        // Calculate each hotel's total from its room types.
        this.loadTotalRoomCounts(data);
      },
      error: (error: unknown) => {
        console.error('Hotel request failed:', error);

        this.errorMessage =
          'Could not load hotels. Check that the backend is running.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * Loads room types without dates and calculates total capacity.
   * This avoids relying on Hotel.totalRooms, which may not match
   * the sum of the hotel's room types.
   */
  private loadTotalRoomCounts(hotels: Hotel[]): void {
    if (hotels.length === 0) {
      return;
    }

    const requests = hotels.map((hotel) =>
      this.http.get<RoomAvailability[]>(
        `http://localhost:8080/api/hotels/${hotel.id}/rooms`
      )
    );

    forkJoin(requests).subscribe({
      next: (hotelRooms) => {
        this.allHotels = this.allHotels.map((hotel, index) => {
          const totalRooms = hotelRooms[index].reduce(
            (total, room) => total + (room.totalRooms ?? 0),
            0
          );

          return {
            ...hotel,
            totalRooms
          };
        });

        this.hotels = this.allHotels;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Room count request failed:', error);

        // Keep the backend Hotel.totalRooms value as a fallback.
        this.cdr.detectChanges();
      }
    });
  }

  get filteredHotels(): Hotel[] {
    const location = this.locationSearch.trim().toLowerCase();
    const amenities = this.amenitiesSearch.trim().toLowerCase();

    const filtered = this.hotels.filter((hotel) => {
      const matchesLocation =
        !location ||
        hotel.location.toLowerCase().includes(location) ||
        hotel.name.toLowerCase().includes(location);

      const matchesAvailability =
        this.availableHotelIds === null ||
        this.availableHotelIds.has(hotel.id);

      const matchesPrice =
        this.maxPrice === null ||
        this.maxPrice <= 0 ||
        hotel.pricePerNight <= this.maxPrice;

      const matchesAmenities =
        !amenities ||
        (hotel.amenities || '').toLowerCase().includes(amenities);

      return (
        matchesLocation &&
        matchesAvailability &&
        matchesPrice &&
        matchesAmenities
      );
    });

    switch (this.sortBy) {
      case 'price-low-high':
        return filtered.sort(
          (a, b) => a.pricePerNight - b.pricePerNight
        );

      case 'price-high-low':
        return filtered.sort(
          (a, b) => b.pricePerNight - a.pricePerNight
        );

      case 'name-a-z':
        return filtered.sort((a, b) =>
          a.name.localeCompare(b.name)
        );

      case 'recommended':
      default:
        return filtered;
    }
  }

  get minCheckOut(): string {
    return this.checkIn || this.today;
  }

  // Returns selected hotels even if a later search filters them out.
  get comparisonHotels(): Hotel[] {
    return this.selectedHotelIds
      .map((id) => this.allHotels.find((hotel) => hotel.id === id))
      .filter((hotel): hotel is Hotel => hotel !== undefined);
  }

  isCompared(hotelId: number): boolean {
    return this.selectedHotelIds.includes(hotelId);
  }

  toggleCompare(hotel: Hotel): void {
    this.comparisonMessage = '';

    if (this.isCompared(hotel.id)) {
      this.selectedHotelIds = this.selectedHotelIds.filter(
        (id) => id !== hotel.id
      );
      return;
    }

    if (this.selectedHotelIds.length >= this.maxCompareHotels) {
      this.comparisonMessage =
        `You can compare up to ${this.maxCompareHotels} hotels at a time. Remove one to add another.`;
      return;
    }

    this.selectedHotelIds = [...this.selectedHotelIds, hotel.id];
  }

  removeFromComparison(hotelId: number): void {
    this.selectedHotelIds = this.selectedHotelIds.filter(
      (id) => id !== hotelId
    );
    this.comparisonMessage = '';
  }

  clearComparison(): void {
    this.selectedHotelIds = [];
    this.comparisonMessage = '';
  }

  // Shows or hides the embedded map for each displayed hotel.
  toggleMapView(): void {
    this.showMapView = !this.showMapView;
  }

  // Opens a Google Maps search in a new browser tab.
  getMapUrl(hotel: Hotel): string {
    const query = `${hotel.name}, ${hotel.location}`;

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  // Returns a trusted Google Maps URL for use in an iframe.
  getMapEmbedUrl(hotel: Hotel): SafeResourceUrl {
    const query = `${hotel.name}, ${hotel.location}`;
    const url =
      `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;

    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  searchHotels(): void {
    this.searchError = '';

    // No dates: show all hotels and their total room counts.
    if (!this.checkIn && !this.checkOut) {
      this.availableHotelIds = null;
      this.searching = false;

      this.allHotels = this.allHotels.map((hotel) => ({
        ...hotel,
        availableRooms: undefined
      }));

      this.hotels = this.allHotels;
      this.cdr.detectChanges();
      return;
    }

    if (!this.checkIn || !this.checkOut) {
      this.searchError =
        'Please select both check-in and check-out dates.';
      return;
    }

    if (this.checkIn < this.today) {
      this.searchError = 'Check-in date cannot be in the past.';
      return;
    }

    if (this.checkOut <= this.checkIn) {
      this.searchError = 'Check-out must be after check-in.';
      return;
    }

    if (this.allHotels.length === 0) {
      this.availableHotelIds = new Set<number>();
      return;
    }

    this.searching = true;
    this.availableHotelIds = null;

    const availabilityRequests = this.allHotels.map((hotel) =>
      this.http.get<RoomAvailability[]>(
        `http://localhost:8080/api/hotels/${hotel.id}/rooms`,
        {
          params: {
            checkIn: this.checkIn,
            checkOut: this.checkOut,
            guests: '1'
          }
        }
      )
    );

    forkJoin(availabilityRequests).subscribe({
      next: (hotelRooms) => {
        const availableIds = new Set<number>();

        this.allHotels = this.allHotels.map((hotel, index) => {
          const rooms = hotelRooms[index];

          // Sum available rooms only for room types that can
          // accommodate the requested guest count.
          const availableRooms = rooms.reduce((total, room) => {
            if (
              room.canAccommodateGuests &&
              room.available
            ) {
              return total + (room.availableRooms ?? 0);
            }

            return total;
          }, 0);

          if (availableRooms > 0) {
            availableIds.add(hotel.id);
          }

          return {
            ...hotel,
            availableRooms
          };
        });

        this.hotels = this.allHotels;
        this.availableHotelIds = availableIds;
        this.searching = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Hotel availability search failed:', error);

        this.searching = false;
        this.searchError =
          'Could not check availability. Please check that the backend is running and try again.';
        this.cdr.detectChanges();
      }
    });
  }

  clearSearch(): void {
    this.locationSearch = '';
    this.checkIn = '';
    this.checkOut = '';
    this.maxPrice = null;
    this.amenitiesSearch = '';
    this.sortBy = 'recommended';
    this.availableHotelIds = null;
    this.searchError = '';
    this.searching = false;

    // Return to total room counts when date filters are cleared.
    this.allHotels = this.allHotels.map((hotel) => ({
      ...hotel,
      availableRooms: undefined
    }));

    this.hotels = this.allHotels;
    this.cdr.detectChanges();
  }

  openMyBookings(): void {
    this.router.navigate(['/my-bookings'])
      .then((navigated) => console.log('Navigation succeeded:', navigated))
      .catch((error) => console.error('Navigation error:', error));
  }

  private getToday(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}