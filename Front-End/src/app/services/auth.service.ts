import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AuthResponse {
  userId: number;
  fullName: string;
  email: string;
  message: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

interface CsrfResponse {
  token: string;
  headerName: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = 'http://localhost:8080/api';
  private csrfToken: string | null = null;
  private csrfHeaderName = 'X-XSRF-TOKEN';

  constructor(private http: HttpClient) {}

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/auth/register`,
      request,
      { withCredentials: true }
    );
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/auth/login`,
      request,
      { withCredentials: true }
    );
  }

  getCurrentUser(): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(
      `${this.apiUrl}/auth/me`,
      { withCredentials: true }
    );
  }

  logout(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/auth/logout`,
      {},
      { withCredentials: true }
    );
  }

  fetchCsrfToken(): Observable<CsrfResponse> {
    return this.http.get<CsrfResponse>(
      `${this.apiUrl}/csrf`,
      { withCredentials: true }
    ).pipe(
      tap(response => {
        this.csrfToken = response.token;
        this.csrfHeaderName = response.headerName || 'X-XSRF-TOKEN';
      })
    );
  }

  getCsrfHeaders(): HttpHeaders {
    let headers = new HttpHeaders();

    if (this.csrfToken) {
      headers = headers.set(this.csrfHeaderName, this.csrfToken);
    }

    return headers;
  }
}