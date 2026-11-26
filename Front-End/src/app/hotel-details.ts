import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Hotel } from './hotel-list';
import { AuthService } from './services/auth.service';

interface RoomType {
  id: number;
  hotelId: number;
  name: string;
  description: string;
  bedType: string;
  roomSizeSqm: number;
  maxGuests: number;
  pricePerNight: number;
  totalRooms: number;
  imageUrl: string;
  amenities: string;
  availableRooms: number;
  available: boolean;
  canAccommodateGuests: boolean;
}

interface DateSuggestion {
  checkIn: string;
  checkOut: string;
  availableRooms: number;
}

interface BookingResponse {
  message: string;
  bookingId?: number;
  bookingReference?: string;
  hotelName?: string;
  roomTypeId?: number;
  roomTypeName?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  nights?: number;
  pricePerNight?: number;
  totalPrice?: number;
}

@Component({
  selector: 'app-hotel-details',
  standalone: true,
  imports: [RouterLink, FormsModule, CurrencyPipe],
  templateUrl: './hotel-details.html',
  styleUrl: './hotel-details.css'
})
export class HotelDetails implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);

  hotel: Hotel | undefined;
  loading = true;
  errorMessage = '';

  roomTypes: RoomType[] = [];
  loadingRooms = false;
  roomError = '';
  selectedRoomTypeId: number | null = null;

  checkIn = '';
  checkOut = '';
  guests = 1;

  dateSuggestions: DateSuggestion[] = [];
  loadingDateSuggestions = false;
  dateSuggestionError = '';

  guestName = '';
  guestEmail = '';

  bookingMessage = '';
  bookingError = '';
  bookingReference = '';
  bookingTotalPrice: number | null = null;
  submittingBooking = false;

  bookingOverviewVisible = false;

  ngOnInit(): void {
    this.restoreBookingDetailsFromUrl();

    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id < 1) {
      this.errorMessage = 'Invalid hotel ID.';
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.http.get<Hotel[]>('http://localhost:8080/api/hotels').subscribe({
      next: (hotels) => {
        this.hotel = hotels.find((item) => item.id === id);

        if (!this.hotel) {
          this.errorMessage = 'Hotel not found.';
          this.loading = false;
          this.cdr.markForCheck();
          return;
        }

        this.loadRoomTypes();
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Hotel details request failed:', error);
        this.errorMessage = 'Could not load hotel details.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private restoreBookingDetailsFromUrl(): void {
    const params = this.route.snapshot.queryParamMap;

    this.checkIn = params.get('checkIn') || '';
    this.checkOut = params.get('checkOut') || '';

    const guestsParam = Number(params.get('guests'));
    if (Number.isInteger(guestsParam) && guestsParam >= 1 && guestsParam <= 10) {
      this.guests = guestsParam;
    }

    const roomIdParam = Number(params.get('roomTypeId'));
    if (Number.isInteger(roomIdParam) && roomIdParam > 0) {
      this.selectedRoomTypeId = roomIdParam;
    }

    // A valid return from sign-in can reopen the booking overview.
    this.bookingOverviewVisible = params.get('bookingStep') === 'review';
  }

  loadRoomTypes(): void {
    if (!this.hotel) {
      return;
    }

    this.loadingRooms = true;
    this.roomError = '';

    this.http.get<RoomType[]>(
      `http://localhost:8080/api/hotels/${this.hotel.id}/rooms`
    ).subscribe({
      next: (rooms) => {
        this.roomTypes = rooms;

        if (
          this.selectedRoomTypeId === null ||
          !rooms.some((room) => room.id === this.selectedRoomTypeId)
        ) {
          this.selectedRoomTypeId = rooms.length > 0 ? rooms[0].id : null;
        }

        this.loadingRooms = false;

        if (rooms.length === 0) {
          this.roomError = 'No room types are currently listed for this hotel.';
        } else if (this.checkIn && this.checkOut) {
          this.refreshAvailability();
        }

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Room types request failed:', error);
        this.roomError = 'Could not load room types. Please try again.';
        this.loadingRooms = false;
        this.cdr.markForCheck();
      }
    });
  }

  onSearchCriteriaChanged(): void {
    this.bookingError = '';
    this.bookingOverviewVisible = false;
    this.clearDateSuggestions();
    this.refreshAvailability();
  }

  refreshAvailability(): void {
    if (!this.hotel || this.roomTypes.length === 0) {
      return;
    }

    if (!this.checkIn || !this.checkOut) {
      this.roomTypes = this.roomTypes.map((room) => ({
        ...room,
        availableRooms: room.totalRooms,
        available: room.totalRooms > 0 && this.guests <= room.maxGuests,
        canAccommodateGuests: this.guests <= room.maxGuests
      }));

      this.clearDateSuggestions();
      this.cdr.markForCheck();
      return;
    }

    if (this.checkOut <= this.checkIn) {
      this.clearDateSuggestions();
      this.cdr.markForCheck();
      return;
    }

    const params = new HttpParams()
      .set('checkIn', this.checkIn)
      .set('checkOut', this.checkOut)
      .set('guests', String(this.guests));

    this.http.get<RoomType[]>(
      `http://localhost:8080/api/hotels/${this.hotel.id}/rooms`,
      { params }
    ).subscribe({
      next: (rooms) => {
        this.roomTypes = rooms;
        this.cdr.markForCheck();
        this.loadDateSuggestionsIfNeeded();
      },
      error: (error) => {
        console.error('Room availability request failed:', error);
        this.roomError = 'Could not refresh room availability.';
        this.clearDateSuggestions();
        this.cdr.markForCheck();
      }
    });
  }

  private loadDateSuggestionsIfNeeded(): void {
    const selectedRoom = this.selectedRoom;

    if (
      !this.hotel ||
      !selectedRoom ||
      !this.checkIn ||
      !this.checkOut ||
      this.checkOut <= this.checkIn ||
      selectedRoom.available ||
      !selectedRoom.canAccommodateGuests
    ) {
      this.clearDateSuggestions();
      return;
    }

    this.loadingDateSuggestions = true;
    this.dateSuggestionError = '';
    this.dateSuggestions = [];

    const params = new HttpParams()
      .set('checkIn', this.checkIn)
      .set('checkOut', this.checkOut)
      .set('guests', String(this.guests));

    this.http.get<DateSuggestion[]>(
      `http://localhost:8080/api/hotels/${this.hotel.id}/rooms/${selectedRoom.id}/date-suggestions`,
      { params }
    ).subscribe({
      next: (suggestions) => {
        this.dateSuggestions = suggestions;
        this.loadingDateSuggestions = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Date suggestions request failed:', error);
        this.dateSuggestionError =
          'Could not load alternative dates. Please try again.';
        this.loadingDateSuggestions = false;
        this.cdr.markForCheck();
      }
    });
  }

  private clearDateSuggestions(): void {
    this.dateSuggestions = [];
    this.loadingDateSuggestions = false;
    this.dateSuggestionError = '';
  }

  applyDateSuggestion(suggestion: DateSuggestion): void {
    this.checkIn = suggestion.checkIn;
    this.checkOut = suggestion.checkOut;
    this.bookingError = '';
    this.bookingMessage = '';
    this.bookingReference = '';
    this.bookingTotalPrice = null;
    this.bookingOverviewVisible = false;

    this.clearDateSuggestions();
    this.refreshAvailability();
    this.cdr.markForCheck();
  }

  selectRoom(roomTypeId: number): void {
    if (this.selectedRoomTypeId === roomTypeId) {
      this.selectedRoomTypeId = null;
    } else {
      this.selectedRoomTypeId = roomTypeId;
    }

    this.bookingError = '';
    this.bookingOverviewVisible = false;
    this.clearDateSuggestions();

    if (this.selectedRoom) {
      this.loadDateSuggestionsIfNeeded();
    }

    this.cdr.markForCheck();
  }

  get selectedRoom(): RoomType | undefined {
    return this.roomTypes.find(
      (room) => room.id === this.selectedRoomTypeId
    );
  }

  get estimatedNights(): number {
    if (!this.checkIn || !this.checkOut || this.checkOut <= this.checkIn) {
      return 0;
    }

    const start = new Date(`${this.checkIn}T00:00:00`);
    const end = new Date(`${this.checkOut}T00:00:00`);

    return Math.round((end.getTime() - start.getTime()) / 86400000);
  }

  get estimatedTotalPrice(): number | null {
    if (!this.selectedRoom || this.estimatedNights < 1) {
      return null;
    }

    return this.selectedRoom.pricePerNight * this.estimatedNights;
  }

  /**
   * Validates the form, checks authentication, and opens the overview.
   * This method does not create a booking.
   */
  submitBooking(): void {
    this.bookingMessage = '';
    this.bookingError = '';
    this.bookingReference = '';
    this.bookingTotalPrice = null;

    if (!this.validateBookingDetails()) {
      return;
    }

    this.authService.getCurrentUser().subscribe({
      next: () => {
        this.bookingOverviewVisible = true;
        this.cdr.markForCheck();
      },
      error: () => {
        this.redirectToSignIn();
      }
    });
  }

  /**
   * Called only after the user explicitly confirms the overview.
   * This is the only method that sends POST /api/bookings.
   */
  confirmBooking(): void {
    this.bookingError = '';

    if (!this.validateBookingDetails()) {
      this.bookingOverviewVisible = false;
      return;
    }

    if (!this.bookingOverviewVisible) {
      this.bookingError = 'Please review your booking details first.';
      return;
    }

    if (!this.hotel || !this.selectedRoom) {
      this.bookingError = 'Hotel details or room selection are unavailable.';
      return;
    }

    this.submittingBooking = true;

    const bookingRequest = {
      hotelId: this.hotel.id,
      roomTypeId: this.selectedRoom.id,
      checkIn: this.checkIn,
      checkOut: this.checkOut,
      guests: this.guests
    };

    this.authService.fetchCsrfToken().subscribe({
      next: () => {
        this.http.post<BookingResponse>(
          'http://localhost:8080/api/bookings',
          bookingRequest,
          {
            withCredentials: true,
            headers: this.authService.getCsrfHeaders()
          }
        ).subscribe({
          next: (response) => {
            this.bookingMessage = response.message;
            this.bookingReference = response.bookingReference || '';
            this.bookingTotalPrice = response.totalPrice ?? null;

            this.bookingOverviewVisible = false;
            this.submittingBooking = false;
            this.refreshAvailability();
            this.cdr.markForCheck();
          },
          error: (error) => {
            console.error('Booking request failed:', error);

            if (error.status === 401 || error.status === 403) {
              this.submittingBooking = false;
              this.cdr.markForCheck();
              this.redirectToSignIn();
              return;
            }

            this.bookingError =
              error?.error?.message ||
              'Could not create the booking. Please try again.';

            this.submittingBooking = false;
            this.refreshAvailability();
            this.cdr.markForCheck();
          }
        });
      },
      error: (error) => {
        console.error('Could not fetch CSRF token:', error);
        this.bookingError =
          'Could not prepare the secure booking request. Please try again.';
        this.submittingBooking = false;
        this.cdr.markForCheck();
      }
    });
  }

  editBooking(): void {
    this.bookingOverviewVisible = false;
    this.bookingError = '';
    this.cdr.markForCheck();
  }

  private validateBookingDetails(): boolean {
    if (!this.hotel) {
      this.bookingError = 'Hotel details are not available.';
      return false;
    }

    if (!this.selectedRoom) {
      this.bookingError = 'Please select a room type.';
      return false;
    }

    if (!this.checkIn || !this.checkOut) {
      this.bookingError = 'Please select both check-in and check-out dates.';
      return false;
    }

    const today = new Date();
    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')
    ].join('-');

    if (this.checkIn < todayString) {
      this.bookingError = 'Check-in cannot be in the past.';
      return false;
    }

    if (this.checkOut <= this.checkIn) {
      this.bookingError = 'Check-out must be after check-in.';
      return false;
    }

    if (!Number.isInteger(this.guests) || this.guests < 1 || this.guests > 10) {
      this.bookingError = 'Guests must be between 1 and 10.';
      return false;
    }

    if (this.guests > this.selectedRoom.maxGuests) {
      this.bookingError =
        `This room can accommodate up to ${this.selectedRoom.maxGuests} guests.`;
      return false;
    }

    if (!this.selectedRoom.available) {
      this.bookingError =
        'This room type is not available for the selected dates.';
      return false;
    }

    return true;
  }

  private redirectToSignIn(): void {
    const hotelId = this.hotel?.id;

    if (!hotelId) {
      void this.router.navigate(['/sign-in']);
      return;
    }

    const returnUrl = this.router.serializeUrl(
      this.router.createUrlTree(['/hotels', hotelId], {
        queryParams: {
          checkIn: this.checkIn,
          checkOut: this.checkOut,
          guests: this.guests,
          roomTypeId: this.selectedRoomTypeId,
          bookingStep: 'review'
        }
      })
    );

    void this.router.navigate(['/sign-in'], {
      queryParams: { returnUrl }
    });
  }
}