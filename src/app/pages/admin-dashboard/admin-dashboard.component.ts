import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { ProductData } from '../../core/models/product.model';
import { AdminProductModalComponent } from '../../components/admin-product-modal/admin-product-modal.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AdminProductModalComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  productService = inject(ProductService);
  analyticsService = inject(AnalyticsService);
  private authService = inject(AuthService);
  private router = inject(Router);

  activeTab: 'products' | 'analytics' = 'products';
  isModalOpen = false;
  editingProduct: ProductData | null = null;
  searchFilter = '';
  categoryFilter = 'all';
  message: { type: 'success' | 'error'; text: string } | null = null;

  ngOnInit(): void {
    this.fetchData();
    this.loadAnalytics();
  }

  fetchData() {
    this.productService.fetchProducts().subscribe();
  }

  loadAnalytics() {
    this.analyticsService.fetchAnalytics().subscribe();
  }

  switchTab(tab: 'products' | 'analytics') {
    this.activeTab = tab;
    if (tab === 'analytics') {
      this.loadAnalytics();
    }
  }

  handleLogout() {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/admin/login']);
    });
  }

  openAddModal() {
    this.editingProduct = null;
    this.isModalOpen = true;
  }

  openEditModal(product: ProductData) {
    this.editingProduct = product;
    this.isModalOpen = true;
  }

  handleSave(productData: Partial<ProductData>) {
    if (this.editingProduct && this.editingProduct._id) {
      this.productService.updateProduct(this.editingProduct._id, productData).subscribe({
        next: (res) => {
          if (res.success) {
            this.message = { type: 'success', text: `Product updated successfully!` };
            this.fetchData();
          } else {
            this.message = { type: 'error', text: res.error || 'Update failed' };
          }
        }
      });
    } else {
      this.productService.createProduct(productData).subscribe({
        next: (res) => {
          if (res.success) {
            this.message = { type: 'success', text: `New product added to MongoDB!` };
            this.fetchData();
          } else {
            this.message = { type: 'error', text: res.error || 'Create failed' };
          }
        }
      });
    }
  }

  handleDelete(id: string, title: string) {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    this.productService.deleteProduct(id).subscribe({
      next: (res) => {
        if (res.success) {
          this.message = { type: 'success', text: `"${title}" deleted successfully.` };
          this.fetchData();
        } else {
          this.message = { type: 'error', text: res.error || 'Delete failed' };
        }
      }
    });
  }

  handleReSeed() {
    if (!confirm('Re-seeding will reset the database to default initial products. Continue?')) return;
    this.productService.reSeedDatabase().subscribe({
      next: (res) => {
        if (res.success) {
          this.message = { type: 'success', text: 'Database re-seeded successfully!' };
          this.fetchData();
        }
      }
    });
  }

  handleClearAnalytics() {
    if (!confirm('Are you sure you want to clear all analytics tracking history? This action cannot be undone.')) return;
    this.analyticsService.clearAnalytics().subscribe({
      next: (res) => {
        if (res.success) {
          this.message = { type: 'success', text: 'Analytics history cleared successfully!' };
        }
      }
    });
  }

  getFilteredProducts(): ProductData[] {
    const list = this.productService.products();
    return list.filter((p) => {
      const matchesCat = this.categoryFilter === 'all' || p.category === this.categoryFilter;
      const q = this.searchFilter.toLowerCase().trim();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags?.some((t) => t.toLowerCase().includes(q));

      return matchesCat && matchesQuery;
    });
  }

  getTotalCount(): number { return this.productService.products().length; }
  getLiveCount(): number { return this.productService.products().filter((p) => p.status.toLowerCase().includes('live')).length; }
  getExtensionCount(): number { return this.productService.products().filter((p) => p.category === 'extension').length; }
  getCloudCount(): number { return this.productService.products().filter((p) => p.category === 'cloud').length; }
  getAiCount(): number { return this.productService.products().filter((p) => p.category === 'ai').length; }

  getTopVisitedPage(): string {
    const summary = this.analyticsService.summary();
    if (summary && summary.topPages && summary.topPages.length > 0) {
      return summary.topPages[0].path;
    }
    return 'N/A';
  }

  formatRelativeTime(dateString: string): string {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    return `${diffDays}d ago`;
  }
}
