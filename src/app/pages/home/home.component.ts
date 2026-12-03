import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ProductService } from '../../core/services/product.service';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { HeroComponent } from '../../components/hero/hero.component';
import { CatalogStatsComponent } from '../../components/catalog-stats/catalog-stats.component';
import { CategoryFilterComponent } from '../../components/category-filter/category-filter.component';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { PrinciplesSectionComponent } from '../../components/principles-section/principles-section.component';
import { FooterComponent } from '../../components/footer/footer.component';

@Component({
  selector: 'app-home',
  imports: [
    NavbarComponent,
    HeroComponent,
    CatalogStatsComponent,
    CategoryFilterComponent,
    ProductCardComponent,
    PrinciplesSectionComponent,
    FooterComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  protected readonly productService = inject(ProductService);

  ngOnInit(): void {
    this.fetchData();
  }

  protected fetchData(): void {
    this.productService.fetchProducts().subscribe();
  }

  protected resetFilters(): void {
    this.productService.activeCategory.set('all');
    this.productService.searchQuery.set('');
  }
}
