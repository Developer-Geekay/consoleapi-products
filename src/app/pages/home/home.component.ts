import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../core/services/product.service';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { HeroComponent } from '../../components/hero/hero.component';
import { CategoryFilterComponent } from '../../components/category-filter/category-filter.component';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { PrinciplesSectionComponent } from '../../components/principles-section/principles-section.component';
import { FooterComponent } from '../../components/footer/footer.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    NavbarComponent,
    HeroComponent,
    CategoryFilterComponent,
    ProductCardComponent,
    PrinciplesSectionComponent,
    FooterComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  productService = inject(ProductService);

  ngOnInit(): void {
    this.fetchData();
  }

  fetchData() {
    this.productService.fetchProducts().subscribe();
  }

  resetFilters() {
    this.productService.activeCategory.set('all');
    this.productService.searchQuery.set('');
  }
}
