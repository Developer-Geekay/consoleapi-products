import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { AnalyticsSummary } from '../models/analytics.model';

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private http = inject(HttpClient);

  summary = signal<AnalyticsSummary | null>(null);
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);

  trackVisit(path: string): void {
    if (!path || path.startsWith('/api') || path.startsWith('/admin')) {
      return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const payload = {
      siteId: 'consoleapi-products',
      path,
      fullUrl: window.location.href,
      referrer: document.referrer || '',
      utm_source: urlParams.get('utm_source') || '',
      utm_medium: urlParams.get('utm_medium') || '',
      utm_campaign: urlParams.get('utm_campaign') || '',
      utm_content: urlParams.get('utm_content') || '',
      utm_term: urlParams.get('utm_term') || '',
    };

    this.http.post('/api/analytics/visit', payload).subscribe({
      error: (err) => console.error('Failed to record visit:', err),
    });
  }

  fetchAnalytics(): Observable<any> {
    this.isLoading.set(true);
    this.error.set(null);

    return this.http.get<any>('/api/admin/analytics').pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.summary.set(res.data);
        } else {
          this.error.set(res.error || 'Failed to fetch analytics');
        }
        this.isLoading.set(false);
      }),
      catchError((err) => {
        this.error.set(err.message || 'Error connecting to analytics endpoint');
        this.isLoading.set(false);
        return of(null);
      })
    );
  }

  clearAnalytics(): Observable<any> {
    return this.http.delete<any>('/api/admin/analytics').pipe(
      tap((res) => {
        if (res.success) {
          this.summary.set({
            totalVisits: 0,
            uniqueVisitors: 0,
            todayVisits: 0,
            topPages: [],
            deviceBreakdown: { Desktop: 0, Mobile: 0, Tablet: 0, Bot: 0 },
            recentVisits: [],
          });
        }
      })
    );
  }
}
