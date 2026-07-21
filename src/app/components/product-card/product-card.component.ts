import { Component, Input, SecurityContext, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { ProductData } from '../../core/models/product.model';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css'
})
export class ProductCardComponent {
  @Input({ required: true }) product!: ProductData;

  private sanitizer = inject(DomSanitizer);
  imgError = false;

  getSanitizedSvg(svg: string) {
    return this.sanitizer.sanitize(SecurityContext.HTML, svg);
  }

  isExternal(link: string): boolean {
    return link.startsWith('http');
  }

  getFallbackType(): string {
    const s = (this.product.cardStyleClass || '').toLowerCase();
    const t = (this.product.title || '').toLowerCase();

    if (s.includes('hostpanel') || t.includes('hostpanel')) return 'hostpanel';
    if (s.includes('osdevtools') || t.includes('outsystems')) return 'osdevtools';
    if (s.includes('tripwire') || t.includes('tripwire')) return 'tripwire';
    if (s.includes('ai') || t.includes('ai')) return 'ai';
    return 'comingsoon';
  }
}
