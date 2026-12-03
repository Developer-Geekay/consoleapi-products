import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { ProductService } from '../../core/services/product.service';

@Component({
  selector: 'app-category-filter',
  templateUrl: './category-filter.component.html',
  styleUrl: './category-filter.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'onKeydown($event)' },
})
export class CategoryFilterComponent {
  protected readonly productService = inject(ProductService);
  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');

  protected readonly categories = [
    { id: 'all', label: 'All' },
    { id: 'cloud', label: 'DevOps' },
    { id: 'extension', label: 'Extensions' },
    { id: 'ai', label: 'AI' },
  ] as const;

  protected selectCategory(id: string): void {
    this.productService.activeCategory.set(id);
  }

  protected onSearch(event: Event): void {
    this.productService.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchInput().nativeElement.focus();
    }
  }

  protected getCount(id: string): number {
    const c = this.productService.counts();
    if (id === 'all') return c.all || 0;
    if (id === 'extension') return c.extension || 0;
    if (id === 'cloud') return c.cloud || 0;
    if (id === 'ai') return c.ai || 0;
    return 0;
  }
}
