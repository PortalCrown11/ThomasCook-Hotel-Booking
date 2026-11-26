import { Routes } from '@angular/router';

import { HotelList } from './hotel-list';
import { HotelDetails } from './hotel-details';
import { MyBookings } from './my-bookings';
import { SignIn } from './sign-in';
import { authGuard } from './auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: HotelList,
    pathMatch: 'full'
  },
  {
    path: 'hotels/:id',
    component: HotelDetails
  },
  {
    path: 'sign-in',
    component: SignIn
  },
  {
    path: 'my-bookings',
    component: MyBookings,
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: ''
  }
];