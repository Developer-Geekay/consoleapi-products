import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

  isAuthenticated = signal<boolean>(false);
  isChecking = signal<boolean>(true);

  checkAuth(): Observable<boolean> {
    this.isChecking.set(true);
    return this.http.get<any>('/api/admin/auth').pipe(
      map((res) => {
        const auth = res && res.authenticated === true;
        this.isAuthenticated.set(auth);
        this.isChecking.set(false);
        return auth;
      }),
      catchError(() => {
        this.isAuthenticated.set(false);
        this.isChecking.set(false);
        return of(false);
      })
    );
  }

  login(credentials: { username: string; password: string }): Observable<any> {
    return this.http.post<any>('/api/admin/auth', credentials).pipe(
      tap((res) => {
        if (res.success) {
          this.isAuthenticated.set(true);
        }
      })
    );
  }

  logout(): Observable<any> {
    return this.http.delete<any>('/api/admin/auth').pipe(
      tap(() => {
        this.isAuthenticated.set(false);
      })
    );
  }
}
