export interface PageVisit {
  _id?: string;
  path: string;
  fullUrl?: string;
  referrer?: string;
  userAgent?: string;
  ip?: string;
  deviceType?: 'Desktop' | 'Mobile' | 'Tablet' | 'Bot';
  browser?: string;
  timestamp: string;
}

export interface TopPageMetric {
  path: string;
  count: number;
  percentage: number;
  lastVisited: string;
}

export interface DeviceBreakdown {
  Desktop: number;
  Mobile: number;
  Tablet: number;
  Bot: number;
}

export interface AnalyticsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  topPages: TopPageMetric[];
  deviceBreakdown: DeviceBreakdown;
  recentVisits: PageVisit[];
}
