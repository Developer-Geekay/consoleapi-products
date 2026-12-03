import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { HostpanelMapComponent } from '../../components/hostpanel-map/hostpanel-map.component';

/** HostPanel page, on the ConsoleAPI home theme (cyan accent). The dashboard illustration reuses the page palette. */
@Component({
  selector: 'app-hostpanel-page',
  imports: [NavbarComponent, FooterComponent, HostpanelMapComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hostpanel-page.component.css',
  template: `
<div class="cyber-bg">
<app-navbar [compact]="true">
  <span slot="product" class="logo"><span class="tile">H</span><b>HostPanel</b><i>v3</i></span>
  <nav slot="links" aria-label="Sections">
    <a href="#panel" (click)="go($event,'panel')">The panel</a>
    <a href="#modules" (click)="go($event,'modules')">Modules</a>
    <a href="#live" (click)="go($event,'live')">Live logs</a>
    <a href="#arch" (click)="go($event,'arch')">Architecture</a>
  </nav>
  <a slot="cta" class="btn sm" href="#panel" (click)="go($event,'panel')">See the panel</a>
</app-navbar>

<main>
  <section class="w hero">
    <p class="badge"><span class="dot"></span>Self-hosted &middot; Ubuntu, Debian, Raspberry Pi</p>
    <h1>A modern control panel<br />for <em>your own server.</em></h1>
    <p class="lead">One dashboard for web servers, runtimes, databases, SSL, DNS, firewall, mail and backups. Light enough for a Raspberry Pi, with every file kept under <code>/opt/hostpanel</code>.</p>
    <div class="ctas">
      <a class="btn" href="#panel" (click)="go($event,'panel')">See the panel</a>
      <a class="btn ghost" href="#modules" (click)="go($event,'modules')">Browse modules</a>
    </div>
  </section>

  <section class="w sec map-sec" id="panel">
    <h2>Your whole server on one map</h2>
    <p class="sub">The overview shows the host at the centre and every installed module around it, with live status on each.</p>
    <app-hostpanel-map />
    <p class="cap">Sample data. This is how the overview looks.</p>
  </section>

  <section class="w sec" id="modules">
    <h2>Everything on one sidebar</h2>
    <p class="sub">Each area is a package you install when you need it, and each runs as its own isolated service.</p>
    <div class="mods">
      @for (m of modules; track m.t) {
        <article><h3>{{ m.t }}</h3><p>{{ m.d }}</p>
          <ul>@for (x of m.items; track x) { <li>{{ x }}</li> }</ul>
        </article>
      }
    </div>
  </section>

  <section class="w sec" id="live">
    <h2>Live terminal streaming</h2>
    <p class="sub">Installs, runtime setup and restarts stream their output to the page line by line over server-sent events.</p>
    <pre class="term"><code>@for (l of visibleLog(); track $index) {<span [class]="l.c">{{ l.t }}</span>
}<span class="caret"></span></code></pre>
  </section>

  <section class="w sec" id="arch">
    <h2>Architecture</h2>
    <p class="sub">Three layers, each with one job. Nothing talks to the outside world except the core.</p>
    <div class="arch">
      <div class="tier t1">
        <span class="tier-n">1</span>
        <div class="tier-h"><b>Browser</b><small>What you use</small></div>
        <div class="tier-b"><span class="chip">React 18 dashboard</span><span class="chip">Light and dark theme</span><span class="chip">Live log viewer</span></div>
      </div>
      <div class="link"><i></i><span>HTTPS &middot; session login</span><i></i></div>

      <div class="tier t2">
        <span class="tier-n">2</span>
        <div class="tier-h"><b>Core (portald)</b><small>The only public surface</small></div>
        <div class="tier-b core">
          @for (c of core; track c.t) { <div class="mini"><b>{{ c.t }}</b><span>{{ c.d }}</span></div> }
        </div>
      </div>
      <div class="link"><i></i><span>loopback only &middot; HMAC-signed requests</span><i></i></div>

      <div class="tier t3">
        <span class="tier-n">3</span>
        <div class="tier-h"><b>Package daemons</b><small>One service per package, each its own user</small></div>
        <div class="tier-b daemons">
          @for (d of daemons; track d.u) { <div class="dm"><span class="run"></span><b>{{ d.n }}</b><code>{{ d.u }}</code></div> }
        </div>
      </div>
    </div>
  </section>
</main>
<app-footer />
</div>
`,
})
export class HostpanelPageComponent implements OnInit, OnDestroy {
  readonly modules = [
    { t: 'Hosting', d: 'Sites, files, certificates and storage.', items: ['File Manager', "SSL (Let's Encrypt)", 'Object Storage (S3)', 'Mail'] },
    { t: 'Web servers and runtimes', d: 'Serve apps with the stack you prefer.', items: ['Nginx', 'Apache', 'Node.js 18 to 24', 'PHP 8.1 to 8.4'] },
    { t: 'Data', d: 'Databases with one-click provisioning.', items: ['MongoDB', 'MySQL', 'Backup Manager'] },
    { t: 'Security and network', d: 'Lock the box down and reach it safely.', items: ['Security Guard', 'Firewall & Ports', 'DNS Zones', 'WireGuard VPN'] },
    { t: 'Communication', d: 'Send notifications from your server.', items: ['WhatsApp'] },
    { t: 'Operations', d: 'See what changed and who changed it.', items: ['Services', 'Audit Log', 'Live logs', 'Panel Settings'] },
  ];

  readonly core = [
    { t: 'REST API', d: 'FastAPI endpoints for every panel action' },
    { t: 'Audit log', d: 'SQLite record of every admin action' },
    { t: 'Log streaming', d: 'Server-sent events to the browser' },
    { t: 'Package manager', d: 'Installs and updates packages' },
  ];
  readonly daemons = [
    { n: 'Nginx', u: 'hp-nginx' }, { n: 'Apache', u: 'hp-apache' }, { n: 'Node.js', u: 'hp-nodejs' },
    { n: 'MongoDB', u: 'hp-mongodb' }, { n: 'WireGuard', u: 'hp-wireguard' }, { n: 'Backup', u: 'hp-backup' },
  ];

  private readonly script = [
    { t: '> Installing package: nginx', c: 'p' }, { t: 'resolving package manifest...', c: '' },
    { t: 'downloading nginx.tar.gz  [########] 100%', c: '' }, { t: 'creating user hp-nginx (no login shell)', c: '' },
    { t: 'writing /opt/hostpanel/etc/nginx/nginx.conf', c: '' }, { t: 'systemctl start hostpanel-nginxd', c: '' },
    { t: 'ok  nginx is running', c: 'ok' },
  ];
  readonly shownCount = signal(1);
  readonly visibleLog = computed(() => this.script.slice(0, this.shownCount()));
  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.timer = setInterval(() => this.shownCount.update((n) => (n >= this.script.length + 3 ? 1 : n + 1)), 900);
  }
  ngOnDestroy(): void { clearInterval(this.timer); }

  go(e: Event, id: string): void {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
