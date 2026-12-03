import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { AnalyticsService } from '../../core/services/analytics.service';
import { AnalyticsSummary } from '../../core/models/analytics.model';

const RANGES = [7, 30, 90] as const;
const DEVICE_ORDER = ['Desktop', 'Mobile', 'Tablet'] as const;

interface Meter {
  label: string;
  views: number;
  share: number;
}

function toMeters(rows: { label: string; views: number }[]): Meter[] {
  const total = rows.reduce((sum, r) => sum + r.views, 0) || 1;
  return rows.map((r) => ({ ...r, share: Math.round((r.views / total) * 100) }));
}

@Component({
  selector: 'app-admin-analytics',
  imports: [DecimalPipe],
  templateUrl: './admin-analytics.component.html',
  styleUrl: './admin-analytics.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAnalyticsComponent implements OnInit {
  private readonly analytics = inject(AnalyticsService);

  protected readonly ranges = RANGES;
  protected readonly range = signal<number>(30);
  protected readonly summary = signal<AnalyticsSummary | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly average = computed(() => {
    const s = this.summary();
    return s ? Math.round(s.views / s.days) : 0;
  });

  /** Bars scaled to the busiest day. */
  protected readonly bars = computed(() => {
    const s = this.summary();
    if (!s) return [];
    const max = Math.max(1, ...s.series.map((d) => d.views));
    return s.series.map((d) => ({ ...d, height: Math.max(d.views ? 4 : 0, Math.round((d.views / max) * 100)) }));
  });

  protected readonly chartLabel = computed(() => {
    const s = this.summary();
    return s ? `Daily page views for the last ${s.days} days, ${s.views} in total` : '';
  });

  protected readonly pages = computed(() => toMeters((this.summary()?.topPages ?? []).map((p) => ({ label: p.path, views: p.views }))));
  protected readonly sources = computed(() => toMeters((this.summary()?.sources ?? []).map((p) => ({ label: p.source, views: p.views }))));
  protected readonly browsers = computed(() => toMeters((this.summary()?.browsers ?? []).map((p) => ({ label: p.name, views: p.views }))));
  protected readonly devices = computed(() => {
    const d = this.summary()?.devices ?? {};
    return toMeters(DEVICE_ORDER.map((name) => ({ label: name, views: d[name] ?? 0 })).filter((r) => r.views));
  });

  ngOnInit(): void {
    this.load();
  }

  protected setRange(days: number): void {
    this.range.set(days);
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.analytics.fetchSummary(this.range()).subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('Could not load analytics.');
        this.isLoading.set(false);
      },
    });
  }

  protected clearData(): void {
    if (!confirm('Delete all recorded page views? This cannot be undone.')) return;
    this.analytics.clear().subscribe({ next: () => this.load(), error: () => this.error.set('Could not clear analytics.') });
  }
}
