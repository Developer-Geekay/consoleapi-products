export interface DaySeries {
  date: string;
  views: number;
  visitors: number;
}

/** First-party site analytics shown in the backoffice. */
export interface AnalyticsSummary {
  days: number;
  views: number;
  /** Visitor ids rotate daily, so this is the sum of each day's unique visitors. */
  visitors: number;
  todayViews: number;
  series: DaySeries[];
  topPages: { path: string; views: number }[];
  sources: { source: string; views: number }[];
  devices: Record<string, number>;
  browsers: { name: string; views: number }[];
}
