import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ProductService } from '../../core/services/product.service';
import { resolveCard, resolveStatusKind } from '../../core/models/card-config';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { ProductIconComponent } from '../../components/product-icon/product-icon.component';

const RELATED_LIMIT = 3;
const MATURITY_SEGMENTS = [1, 2, 3, 4, 5] as const;

interface Section {
  id: string;
  label: string;
}

@Component({
  selector: 'app-product-detail',
  imports: [
    NgOptimizedImage,
    NgTemplateOutlet,
    RouterLink,
    NavbarComponent,
    FooterComponent,
    ProductCardComponent,
    ProductIconComponent,
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailComponent implements OnInit {
  protected readonly productService = inject(ProductService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);

  private readonly slug = toSignal(this.route.paramMap.pipe(map((p) => p.get('slug') ?? '')), { initialValue: '' });

  protected readonly product = computed(() => this.productService.products().find((p) => p.slug === this.slug()));
  protected readonly card = computed(() => {
    const p = this.product();
    return p ? resolveCard(p) : null;
  });
  protected readonly kind = computed(() => {
    const p = this.product();
    return p ? resolveStatusKind(p) : 'live';
  });
  protected readonly isPipeline = computed(() => this.kind() === 'pipeline');
  protected readonly isExternal = computed(() => !!this.product()?.link.startsWith('http'));
  protected readonly segments = MATURITY_SEGMENTS;

  protected readonly detail = computed(() => this.product()?.detail ?? {});
  protected readonly facts = computed(() => (this.detail().facts ?? []).filter((r) => r.k || r.v));
  protected readonly modules = computed(() => (this.detail().modules ?? []).filter((m) => m.title));
  protected readonly steps = computed(() => (this.detail().steps ?? []).filter((s) => s.title));

  protected readonly log = computed(() =>
    (this.detail().log ?? []).map((text) => ({
      text,
      cls: text.startsWith('>') ? 'p' : /^ok\b/i.test(text) ? 'ok' : '',
    })),
  );

  /** Rows of the spec sheet: platform and status first, then the card's own specs. */
  protected readonly specs = computed(() => {
    const p = this.product();
    const c = this.card();
    if (!p || !c) return [];
    return [{ k: 'Platform', v: p.platformMeta }, { k: 'Status', v: p.status }, ...c.specs].filter((r) => r.v);
  });

  protected readonly related = computed(() =>
    this.productService
      .products()
      .filter((p) => p.slug !== this.slug())
      .slice(0, RELATED_LIMIT),
  );

  protected readonly sections = computed<Section[]>(() => {
    const d = this.detail();
    const list: Section[] = [];
    if (d.image) list.push({ id: 'overview', label: 'Overview' });
    if (this.modules().length) list.push({ id: 'modules', label: 'Modules' });
    if (this.steps().length) list.push({ id: 'how', label: 'How it works' });
    if (this.log().length) list.push({ id: 'live', label: 'Live output' });
    if (this.related().length) list.push({ id: 'related', label: 'More products' });
    return list;
  });

  constructor() {
    effect(() => {
      const p = this.product();
      this.title.setTitle(p ? `${p.title} · ConsoleAPI` : 'Product not found · ConsoleAPI');
    });
  }

  ngOnInit(): void {
    if (!this.productService.products().length) {
      this.productService.fetchProducts().subscribe();
    }
  }

  protected go(event: Event, id: string): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
