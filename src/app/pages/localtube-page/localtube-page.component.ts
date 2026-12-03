import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { FooterComponent } from '../../components/footer/footer.component';

interface Vid { id: number; t: string; ch: string; d: string; len: string; g: string }

/** LocalTube page on the ConsoleAPI home theme (amber accent). The window illustrates the real app (left rail, search bar, chips, thumbnail grid, player + queue) in an interactive window. */
@Component({
  selector: 'app-localtube-page',
  imports: [NgTemplateOutlet, NavbarComponent, FooterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './localtube-page.component.css',
  template: `
<div class="cyber-bg">
<app-navbar [compact]="true">
  <span slot="product" class="brand">Local<b>Tube</b></span>
  <nav slot="links" aria-label="Sections">
    <a href="#app" (click)="go($event,'app')">The app</a>
    <a href="#phone" (click)="go($event,'phone')">Android</a>
    <a href="#stream" (click)="go($event,'stream')">How it streams</a>
    <a href="#keys" (click)="go($event,'keys')">Shortcuts</a>
  </nav>
  <a slot="cta" class="pill-btn" href="/downloads/LocalTube.apk" download>Download APK</a>
</app-navbar>

<main>
  <section class="w hero">
    <p class="eyebrow">Personal &middot; ad-free &middot; no account</p>
    <h1>The YouTube you<br /><span>actually wanted.</span></h1>
    <p class="lead">A calm player for your PC, phone, TV and car. Search, queue, resume and read captions, with nothing in the way.</p>
    <div class="ctas">
      <a class="btn dl" href="/downloads/LocalTube.apk" download>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z"/></svg>Download for Android
      </a>
      <a class="btn tonal" href="#app" (click)="go($event,'app')">Try the interface</a>
    </div>
  </section>

  <!-- the app window -->
  <section class="w" id="app" aria-label="Interactive illustration of the LocalTube web app">
    <div class="win">
      <div class="appbar">
        <span class="brand sm">Local<b>Tube</b></span>
        <div class="search"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"/></svg><span>Search, or paste a link</span><kbd>/</kbd></div>
      </div>

      <div class="body">
        <nav class="rail" aria-label="Illustration: main navigation">
          @for (r of rail; track r.n) {
            <button type="button" class="ri" [class.on]="r.n === 'Home' && view() === 'home'" (click)="r.n === 'Home' && view.set('home')">
              <span class="rico">{{ r.i }}</span>{{ r.n }}
            </button>
          }
        </nav>

        <div class="pane">
          @if (view() === 'home') {
            <div class="chipbar">
              @for (c of cats; track c) { <button type="button" class="chip" [class.on]="cat() === c" (click)="cat.set(c)">{{ c }}</button> }
            </div>
            <h3 class="row-h">Continue watching</h3>
            <div class="grid">
              @for (v of shownCont(); track v.id) { <ng-container [ngTemplateOutlet]="card" [ngTemplateOutletContext]="{ $implicit: v }" /> }
            </div>
            <h3 class="row-h">Recommended for you</h3>
            <div class="grid">
              @for (v of shownRec(); track v.id) { <ng-container [ngTemplateOutlet]="card" [ngTemplateOutletContext]="{ $implicit: v }" /> }
            </div>
          } @else {
            <div class="watch">
              <div class="stage" [style.background]="current().g">
                <button type="button" class="bigplay" (click)="playing.update(p => !p)" [attr.aria-label]="playing() ? 'Pause' : 'Play'">
                  @if (playing()) { <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg> }
                  @else { <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg> }
                </button>
                <span class="caps">Captions are drawn by the page, so they follow the seek bar</span>
                <div class="bar"><div class="seek"><i></i><b></b></div><div class="bar-r"><span>4:12 / {{ current().len }}</span><span>1080p &middot; Theater &middot; 1.0x</span></div></div>
              </div>
              <h3 class="wt">{{ current().t }}</h3>
              <p class="wc">{{ current().ch }}</p>
              <div class="acts"><span class="chip">Add to queue</span><span class="chip">Playback options</span><span class="chip">Audio only</span></div>
              <button type="button" class="back" (click)="view.set('home')">&larr; Back to Home</button>
            </div>
            <aside class="q">
              <h4>Queue</h4>
              @for (v of queue(); track v.id; let i = $index) {
                <div class="qi" [class.on]="i === 0"><span class="th sm" [style.background]="v.g"></span><div><b>{{ v.t }}</b><small>{{ v.ch }}</small></div></div>
              }
            </aside>
          }
        </div>
      </div>
    </div>
    <p class="cap">Click a video to open the player. Titles and channels are made up.</p>
  </section>

  <ng-template #card let-v>
    <article class="vc" tabindex="0" (click)="open(v)" (keydown.enter)="open(v)">
      <div class="th" [style.background]="v.g"><span class="len">{{ v.len }}</span></div>
      <h4>{{ v.t }}</h4><small>{{ v.ch }}</small>
    </article>
  </ng-template>

  <section class="w split" id="phone">
    <div class="phones" aria-hidden="true">
      <div class="phone p1"><div class="notch"></div><div class="art" [style.background]="vids[0].g"></div><b>Now playing</b><div class="ms"><i></i></div><div class="mc"><span>&#9198;</span><span class="pl">&#9654;</span><span>&#9197;</span></div></div>
      <div class="phone p2"><div class="notch"></div><div class="mini-h">Home</div>
        @for (v of vids.slice(1, 4); track v.id) { <div class="mrow"><span class="th xs" [style.background]="v.g"></span><div><b>{{ v.t }}</b></div></div> }
      </div>
    </div>
    <div class="txt">
      <p class="eyebrow">Android &middot; TV &middot; car</p>
      <h2>Native on every screen you own</h2>
      <p class="sub">Kotlin and Jetpack Compose with Media3. Pick where videos come from:</p>
      <div class="seg" role="tablist" aria-label="Source">
        <button type="button" role="tab" [attr.aria-selected]="source() === 'device'" [class.on]="source() === 'device'" (click)="source.set('device')">On the phone</button>
        <button type="button" role="tab" [attr.aria-selected]="source() === 'pc'" [class.on]="source() === 'pc'" (click)="source.set('pc')">Through your PC</button>
      </div>
      <p class="src">{{ sourceText() }}</p>
      <div class="getapp">
        <a class="btn dl" href="/downloads/LocalTube.apk" download>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z"/></svg>Download APK
        </a>
        <span>Version 1.0 &middot; 26 MB &middot; Android</span>
      </div>
      <p class="note">This is a sideloaded build. Allow installs from your browser when Android asks, then open the file.</p>
      <ul class="ticks">
        <li>D-pad focus ring and remote seeking on Android TV</li>
        <li>Audio-only browse tree for Android Auto and Automotive</li>
        <li>Fast start: parallel windows keep playback to a few seconds</li>
      </ul>
    </div>
  </section>

  <section class="w sec" id="stream">
    <p class="eyebrow">Under the hood</p>
    <h2>From a link to playback</h2>
    <ol class="tl">
      @for (s of steps; track s.t; let i = $index) {
        <li><span class="n">{{ i + 1 }}</span><div><h3>{{ s.t }}</h3><p>{{ s.d }}</p></div></li>
      }
    </ol>
  </section>

  <section class="w sec" id="keys">
    <h2>Keyboard first</h2>
    <div class="kbd">
      @for (k of keys; track k.k) { <span><kbd>{{ k.k }}</kbd>{{ k.d }}</span> }
    </div>
  </section>

  <section class="w sec priv">
    <div class="priv-card">
      <h2>Private by design</h2>
      <p>The server listens on your PC only. LAN mode is opt-in, limited to private addresses and protected by a PIN, and your history and playlists stay in your own browser.</p>
      <div class="facts"><span>No account</span><span>No ads</span><span>No telemetry</span><span>Up to 4K</span></div>
    </div>
  </section>
</main>
<app-footer />
</div>
`,
})
export class LocaltubePageComponent {
  readonly view = signal<'home' | 'watch'>('home');
  readonly cat = signal('All');
  readonly playing = signal(false);
  readonly source = signal<'device' | 'pc'>('device');
  readonly selected = signal(0);

  readonly rail = [{ n: 'Home', i: '⌂' }, { n: 'Playlists', i: '☰' }, { n: 'History', i: '↺' }, { n: 'Settings', i: '⚙' }];
  readonly cats = ['All', 'Music', 'Live', 'Gaming', 'News', 'Podcasts', 'Cooking', 'Science', 'Learning'];

  readonly vids: Vid[] = [
    { id: 0, t: 'Deep focus mix for long study sessions', ch: 'Quiet Hours', d: '', len: '1:12:40', g: 'linear-gradient(135deg,#ffb951,#6b3f00)' },
    { id: 1, t: 'Why the sky turns orange at sunset', ch: 'Science Corner', d: '', len: '8:21', g: 'linear-gradient(135deg,#d98b2b,#3a2410)' },
    { id: 2, t: 'Fresh pasta from scratch, no machine', ch: 'Slow Kitchen', d: '', len: '14:05', g: 'linear-gradient(135deg,#9a6a3a,#2a1d10)' },
    { id: 3, t: 'Evening walk through a quiet old town', ch: 'Wander', d: '', len: '23:41', g: 'linear-gradient(135deg,#c79a5c,#4e3417)' },
    { id: 4, t: 'Ten keyboard tricks you will use daily', ch: 'Tech Notes', d: '', len: '10:03', g: 'linear-gradient(135deg,#8c7a5a,#2b2418)' },
    { id: 5, t: 'Acoustic covers, live in the studio', ch: 'Open Strings', d: '', len: '41:18', g: 'linear-gradient(135deg,#e0a243,#5a3510)' },
    { id: 6, t: 'How tides really work', ch: 'Science Corner', d: '', len: '6:54', g: 'linear-gradient(135deg,#7a8a6a,#233020)' },
    { id: 7, t: 'Weekly news roundup, in plain words', ch: 'Plain Daily', d: '', len: '12:30', g: 'linear-gradient(135deg,#b07a4a,#35200f)' },
  ];
  readonly shownCont = computed(() => this.vids.slice(0, 4));
  readonly shownRec = computed(() => {
    const c = this.cat();
    const rest = this.vids.slice(4);
    return c === 'All' ? rest : [...rest.slice(this.cats.indexOf(c) % rest.length), ...rest.slice(0, this.cats.indexOf(c) % rest.length)];
  });
  readonly current = computed(() => this.vids[this.selected()]);
  readonly queue = computed(() => [this.current(), ...this.vids.filter((v) => v.id !== this.selected()).slice(0, 4)]);

  readonly sourceText = computed(() =>
    this.source() === 'device'
      ? 'The phone looks videos up itself with NewPipeExtractor. No PC and no PIN, and it keeps working away from home.'
      : 'Point the app at your PC server over the home network. It uses the PIN shown at startup and only talks to private addresses.',
  );

  readonly steps = [
    { t: 'Resolve', d: 'yt-dlp picks separate H.264 video and AAC audio streams, up to the quality you chose.' },
    { t: 'Join', d: 'ffmpeg copies them into one fragmented MP4 with no re-encoding, so the CPU stays idle.' },
    { t: 'Read ahead', d: 'A parallel loader pulls windows of the stream ahead of the player, so playback starts in seconds.' },
    { t: 'Seek in sync', d: 'Seeks snap to the nearest keyframe and the page tracks the offset, so captions and the clock stay correct.' },
  ];
  readonly keys = [
    { k: '/', d: 'search' }, { k: 'Space', d: 'play' }, { k: 'J / L', d: '±10s' }, { k: 'M', d: 'mute' },
    { k: 'F', d: 'full screen' }, { k: 'T', d: 'theater' }, { k: 'C', d: 'captions' }, { k: 'A', d: 'audio only' }, { k: 'N / P', d: 'next / prev' },
  ];

  open(v: Vid): void { this.selected.set(v.id); this.playing.set(false); this.view.set('watch'); }
  go(e: Event, id: string): void {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
