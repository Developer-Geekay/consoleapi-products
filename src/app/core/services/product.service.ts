import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { ProductData, Counts, PrincipleData } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);

  // Reactive State Signals
  products = signal<ProductData[]>([]);
  principles = signal<PrincipleData[]>([]);
  counts = signal<Counts>({ all: 0, extension: 0, cloud: 0, ai: 0 });
  isLoading = signal<boolean>(true);
  error = signal<string | null>(null);

  // Active Filter Signals
  activeCategory = signal<string>('all');
  searchQuery = signal<string>('');

  // Computed Signal for instant search & category filtering
  filteredProducts = computed(() => {
    const list = this.products();
    const cat = this.activeCategory();
    const q = this.searchQuery().toLowerCase().trim();

    return list.filter((product) => {
      const matchesCategory =
        cat === 'all' || product.category === cat || product.category === 'all';

      if (!matchesCategory) return false;

      if (!q) return true;

      const titleMatch = product.title.toLowerCase().includes(q);
      const descMatch = product.description.toLowerCase().includes(q);
      const tagsMatch = product.tags?.some((t) => t.toLowerCase().includes(q));
      const keywordsMatch = product.keywords?.some((k) => k.toLowerCase().includes(q));

      return titleMatch || descMatch || tagsMatch || keywordsMatch;
    });
  });

  /** `includeHidden` lists drafts too; the server only honours it for an admin session. */
  fetchProducts(includeHidden = false): Observable<any> {
    this.isLoading.set(true);
    this.error.set(null);

    const params = includeHidden ? { includeHidden: 'true' } : undefined;
    return this.http.get<any>('/api/products', { params }).pipe(
      tap((res) => {
        if (res.success) {
          this.products.set(res.data || []);
          if (res.counts) this.counts.set(res.counts);
          if (res.principles) this.principles.set(res.principles);
        } else {
          this.error.set(res.error || 'Failed to fetch products');
        }
        this.isLoading.set(false);
      }),
      catchError((err) => {
        this.error.set(err.message || 'Failed to connect to backend server');
        this.isLoading.set(false);
        return of(null);
      })
    );
  }

  createProduct(productData: Partial<ProductData>): Observable<any> {
    return this.http.post<any>('/api/products', productData);
  }

  updateProduct(id: string, productData: Partial<ProductData>): Observable<any> {
    return this.http.put<any>(`/api/products/${id}`, productData);
  }

  deleteProduct(id: string): Observable<any> {
    return this.http.delete<any>(`/api/products/${id}`);
  }


}
