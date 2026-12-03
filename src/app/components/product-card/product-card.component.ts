import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductData } from '../../core/models/product.model';
import { hasDetailContent, resolveCard, resolveStatusKind } from '../../core/models/card-config';
import { ProductIconComponent } from '../product-icon/product-icon.component';

const MATURITY_SEGMENTS = [1, 2, 3, 4, 5] as const;

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, ProductIconComponent],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
})
export class ProductCardComponent {
  readonly product = input.required<ProductData>();
  /** Renders the hover state permanently (used by the backoffice preview). */
  readonly forceHover = input(false);

  protected readonly card = computed(() => resolveCard(this.product()));
  protected readonly statusKind = computed(() => resolveStatusKind(this.product()));
  protected readonly isPipeline = computed(() => this.statusKind() === 'pipeline');
  protected readonly isExternal = computed(() => this.product().link.startsWith('http'));
  protected readonly segments = MATURITY_SEGMENTS;

  protected readonly rootClass = computed(() => {
    const c = this.card();
    return [
      'pc',
      `frame-${c.frame}`,
      `fx-${c.fx}`,
      c.grid ? 'grid-on' : '',
      this.forceHover() ? 'is-hover' : '',
    ]
      .filter(Boolean)
      .join(' ');
  });

  /** Cards link their title to the product page once it has detail content. */
  protected readonly hasDetail = computed(() => hasDetailContent(this.product().detail) && !!this.product().slug);
}
