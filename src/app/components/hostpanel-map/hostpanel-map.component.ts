import { ChangeDetectionStrategy, Component } from '@angular/core';

interface Gauge {
  label: string;
  note: string;
  value: string;
  unit: string;
  /** Share drawn on the ring, 0-100. */
  pct: number;
}

interface Item {
  name: string;
  icon: string;
  note: string;
}

const RING_LENGTH = 2 * Math.PI * 10;

/** Simple stroke icons, drawn on a 24x24 grid. */
const ICONS: Record<string, string> = {
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  chat: 'M4 20l1.5-4.5A8 8 0 1 1 9 18.5L4 20Z',
  shield: 'M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3ZM9 12l2 2 4-4',
  vpn: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  backup: 'M4 5h16v4H4zM5 9v10h14V9M10 13h4',
  database: 'M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3ZM20 7v5c0 1.7-3.6 3-8 3s-8-1.3-8-3V7M20 12v5c0 1.7-3.6 3-8 3s-8-1.3-8-3v-5',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  cubes: 'M12 3l4 2.3v4.4L12 12 8 9.7V5.3L12 3ZM7 12l4 2.3v4.4L7 21l-4-2.3v-4.4L7 12ZM17 12l4 2.3v4.4L17 21l-4-2.3v-4.4L17 12Z',
  lock: 'M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3ZM9.5 13h5v3h-5zM10.5 13v-1a1.5 1.5 0 0 1 3 0v1',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  dns: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  firewall: 'M3 5h18v4H3zM3 9h9v5H3zM12 9h9v5h-9zM3 14h5v5H3zM8 14h8v5H8zM16 14h5v5h-5z',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  box: 'M12 3l8 4v10l-8 4-8-4V7l8-4ZM4 7l8 4 8-4M12 11v10',
  load: 'M3 16l4-5 3 3 4-7 3 5 4-2',
  host: 'M3 4h18v12H3zM8 20h8M12 16v4',
};

/**
 * Illustration of the HostPanel overview: one host at the centre, every installed module
 * around it. Figures are sample data. On narrow screens the map stacks into a single column.
 */
@Component({
  selector: 'app-hostpanel-map',
  templateUrl: './hostpanel-map.component.html',
  styleUrl: './hostpanel-map.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HostpanelMapComponent {
  protected readonly host = { name: 'hostpanel', detail: 'Ubuntu 26.04 LTS · up 96 d 4 h' };
  protected readonly internet = { ports: '6 ports open', traffic: '↓ 31.5 kbit/s · ↑ 44.3 kbit/s' };

  protected readonly gauges: Gauge[] = [
    { label: 'CPU · 4 cores', note: '', value: '26', unit: '%', pct: 26 },
    { label: 'Memory', note: '2.6 GB of 7.7 GB', value: '34', unit: '%', pct: 34 },
    { label: 'Disk', note: '27 GB of 73 GB', value: '37', unit: '%', pct: 37 },
  ];
  protected readonly load = { value: '0.45', label: 'Load average' };

  protected readonly database: Item[] = [{ name: 'MongoDB', icon: 'database', note: 'Running' }];
  protected readonly tools: Item[] = [
    { name: 'WhatsApp', icon: 'chat', note: 'Running' },
    { name: 'Security Guard', icon: 'shield', note: 'Running' },
    { name: 'WireGuard VPN', icon: 'vpn', note: 'Running' },
    { name: 'Backup Manager', icon: 'backup', note: 'Running' },
  ];
  protected readonly storage: Item[] = [
    { name: 'File Manager', icon: 'folder', note: 'Running' },
    { name: 'Object Storage (S3)', icon: 'cubes', note: 'Running' },
  ];
  protected readonly services: Item[] = [
    { name: 'SSL Certificates', icon: 'lock', note: '3 primary domains · 16 TLS certificates' },
    { name: 'Mail', icon: 'mail', note: '3 domains · 2 boxes' },
    { name: 'Nginx', icon: 'N', note: '14 server blocks' },
    { name: 'Apache', icon: 'A', note: '0 virtual hosts' },
    { name: 'Node.js', icon: 'JS', note: '11 apps · 2 runtimes' },
  ];
  protected readonly core: Item[] = [
    { name: 'DNS', icon: 'dns', note: 'zones' },
    { name: 'Firewall', icon: 'firewall', note: '6 open' },
    { name: 'Services', icon: 'gear', note: '14 of 14 up' },
    { name: 'Packages', icon: 'box', note: '12 in use' },
  ];

  protected path(icon: string): string {
    return ICONS[icon] ?? '';
  }

  protected isLetter(icon: string): boolean {
    return !(icon in ICONS);
  }

  protected dash(pct: number): string {
    return `${(pct / 100) * RING_LENGTH} ${RING_LENGTH}`;
  }
}
