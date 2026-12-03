import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ProductService } from '../../core/services/product.service';
import { resolveStatusKind } from '../../core/models/card-config';

@Component({
  selector: 'app-catalog-stats',
  templateUrl: './catalog-stats.component.html',
  styleUrl: './catalog-stats.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogStatsComponent {
  private readonly productService = inject(ProductService);

  protected readonly metrics = computed(() => {
    const kinds = this.productService.products().map(resolveStatusKind);
    const pad = (n: number) => String(n).padStart(2, '0');
    return [
      { label: 'Total nodes', value: pad(kinds.length), color: '#fff' },
      { label: 'Live', value: pad(kinds.filter((k) => k === 'live').length), color: '#4ade80' },
      { label: 'Beta', value: pad(kinds.filter((k) => k === 'beta').length), color: '#b18cff' },
      { label: 'In pipeline', value: pad(kinds.filter((k) => k === 'pipeline').length), color: '#ffc857' },
    ];
  });
}
