import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { AnalyticsSummary } from '../models/analytics.model';

/**
 * First-party analytics: page views go to this app's own API and are read back in the backoffice.
 * No cookies are set, and visitors who send Do Not Track are not counted.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);

  trackVisit(path: string): void {
    if (!path || path.startsWith('/api') || path.startsWith('/admin')) return;
    if (navigator.doNotTrack === '1') return;

    const params = new URLSearchParams(window.location.search);
    const payload = {
      path,
      referrer: document.referrer || '',
      utm_source: params.get('utm_source') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
    };
    // Tracking must never get in the way of the page, so failures are ignored.
    this.http.post('/api/analytics/visit', payload).subscribe({ error: () => undefined });
  }

  fetchSummary(days: number): Observable<AnalyticsSummary> {
    return this.http
      .get<{ success: boolean; data: AnalyticsSummary }>('/api/admin/analytics', { params: { days } })
      .pipe(map((res) => res.data));
  }

  clear(): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>('/api/admin/analytics');
  }
}
