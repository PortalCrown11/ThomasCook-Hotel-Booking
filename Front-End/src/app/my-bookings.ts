import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from './services/auth.service';

interface Booking {
  id: number;
  bookingReference: string;
  hotelName: string;
  location: string;
  guestName: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: string;
}

interface BookingActionResponse {
  message: string;
  bookingReference?: string;
  status?: string;
}

interface CsrfResponse {
  token: string;
  headerName: string;
}

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './my-bookings.html',
  styleUrl: './my-bookings.css'
})
export class MyBookings implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = 'http://localhost:8080/api/bookings';
  private readonly csrfUrl = 'http://localhost:8080/api/csrf';

  bookings: Booking[] = [];
  upcomingBookings: Booking[] = [];
  pastBookings: Booking[] = [];

  booking: Booking | null = null;

  loading = false;
  lookingUp = false;
  cancelling = false;
  loggingOut = false;

  bookingError = '';
  bookingMessage = '';

  reference = '';
  email = '';

  ngOnInit(): void {
    this.loadBookings();
  }

  loadBookings(): void {
    this.loading = true;
    this.bookingError = '';

    this.http.get<Booking[]>(this.apiUrl, {
      withCredentials: true
    }).subscribe({
      next: (data) => {
        this.bookings = data ?? [];
        this.updateBookingGroups();

        // Keep a looked-up booking in sync with the refreshed list.
        if (this.booking) {
          const refreshedBooking = this.bookings.find(
            item => item.bookingReference === this.booking!.bookingReference
          );

          if (refreshedBooking) {
            this.booking = refreshedBooking;
          }
        }

        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Could not load bookings:', error);

        this.bookingError =
          error?.status === 401
            ? 'Please sign in to view your bookings.'
            : 'Could not load your bookings. Please try again.';

        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private updateBookingGroups(): void {
    const today = this.getLocalDateString();

    this.upcomingBookings = this.bookings
      .filter(booking => this.getDateOnly(booking.checkOut) >= today)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

    this.pastBookings = this.bookings
      .filter(booking => this.getDateOnly(booking.checkOut) < today)
      .sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  }

  private getLocalDateString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private getDateOnly(dateValue: string): string {
    return dateValue ? dateValue.slice(0, 10) : '';
  }

  lookupBooking(): void {
    this.bookingError = '';
    this.bookingMessage = '';
    this.booking = null;

    const reference = this.reference.trim();

    if (!reference) {
      this.bookingError = 'Enter your booking reference.';
      return;
    }

    if (this.lookingUp) {
      return;
    }

    this.lookingUp = true;

    this.http.get<Booking>(`${this.apiUrl}/lookup`, {
      params: {
        reference
      },
      withCredentials: true
    }).subscribe({
      next: (booking) => {
        this.booking = booking;
        this.lookingUp = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Booking lookup failed:', error);

        this.bookingError =
          error?.status === 401
            ? 'Please sign in to look up your booking.'
            : error?.error?.message ||
              'No matching booking was found in your signed-in account.';

        this.lookingUp = false;
        this.cdr.markForCheck();
      }
    });
  }

  cancelBooking(): void {
    const selectedBooking = this.booking;

    if (!selectedBooking) {
      this.bookingError = 'Select a booking before cancelling it.';
      return;
    }

    if (selectedBooking.status.toUpperCase() === 'CANCELLED') {
      this.bookingError = 'This booking has already been cancelled.';
      return;
    }

    if (this.cancelling) {
      return;
    }

    this.bookingError = '';
    this.bookingMessage = '';
    this.cancelling = true;

    this.http.get<CsrfResponse>(this.csrfUrl, {
      withCredentials: true
    }).subscribe({
      next: (csrf) => {
        this.http.delete<BookingActionResponse>(`${this.apiUrl}/cancel`, {
          params: {
            reference: selectedBooking.bookingReference,
            email: selectedBooking.guestEmail
          },
          headers: {
            [csrf.headerName]: csrf.token
          },
          withCredentials: true
        }).subscribe({
          next: (response) => {
            const updatedStatus = response.status || 'CANCELLED';

            this.bookingMessage = response.message;

            this.booking = {
              ...selectedBooking,
              status: updatedStatus
            };

            this.bookings = this.bookings.map(item =>
              item.bookingReference === selectedBooking.bookingReference
                ? { ...item, status: updatedStatus }
                : item
            );

            this.updateBookingGroups();

            this.cancelling = false;
            this.loadBookings();
            this.cdr.markForCheck();
          },
          error: (error) => {
            console.error('Booking cancellation failed:', error);

            this.bookingError =
              error?.error?.message ||
              'Could not cancel the booking. Please try again.';

            this.cancelling = false;
            this.cdr.markForCheck();
          }
        });
      },
      error: (error) => {
        console.error('Could not get CSRF token:', error);

        this.bookingError =
          'Could not prepare the cancellation request. Please try again.';

        this.cancelling = false;
        this.cdr.markForCheck();
      }
    });
  }

  logout(): void {
    if (this.loggingOut) {
      return;
    }

    this.loggingOut = true;
    this.bookingError = '';
    this.bookingMessage = '';

    this.authService.logout().subscribe({
      next: () => {
        this.loggingOut = false;
        this.cdr.markForCheck();
        this.router.navigate(['/sign-in']);
      },
      error: (error) => {
        console.error('Logout failed:', error);

        this.bookingError = 'Could not log out. Please try again.';
        this.loggingOut = false;
        this.cdr.markForCheck();
      }
    });
  }
}