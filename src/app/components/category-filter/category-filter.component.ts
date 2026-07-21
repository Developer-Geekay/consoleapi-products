import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../core/services/product.service';

@Component({
  selector: 'app-category-filter',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-filter.component.html',
  styleUrl: './category-filter.component.css'
})
export class CategoryFilterComponent {
  productService = inject(ProductService);

  categories = [
    { id: 'all', label: 'All Products' },
    { id: 'extension', label: 'Chrome Extensions' },
    { id: 'cloud', label: 'DevOps & Server' },
    { id: 'ai', label: 'AI & Automation' },
  ];

  selectCategory(id: string) {
    this.productService.activeCategory.set(id);
  }

  getCount(id: string): number {
    const c = this.productService.counts();
    if (id === 'all') return c.all || 0;
    if (id === 'extension') return c.extension || 0;
    if (id === 'cloud') return c.cloud || 0;
    if (id === 'ai') return c.ai || 0;
    return 0;
  }
}
