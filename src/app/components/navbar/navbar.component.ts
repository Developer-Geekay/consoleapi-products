import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';

/**
 * Site header. The default form (home page) is the status line plus brand bar.
 * `compact` is the single sticky bar used on product pages: brand, then the page's own
 * content projected into the `product`, `links` and `cta` slots.
 */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.sticky-bar]': 'compact()' },
})
export class NavbarComponent {
  readonly compact = input(false);

  private readonly productService = inject(ProductService);

  protected readonly nodeCount = computed(() => String(this.productService.products().length).padStart(2, '0'));
}
