import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SafeHtml } from '@angular/platform-browser';
import { ProductData } from '../../core/models/product.model';
import { SvgSanitizerService } from '../../core/services/svg-sanitizer.service';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css'
})
export class ProductCardComponent {
  @Input({ required: true }) product!: ProductData;

  private svgSanitizer = inject(SvgSanitizerService);
  imgError = false;

  getSanitizedSvg(svg: string): SafeHtml {
    // iconSvg is API-writable; DOMPurify strips scripts/handlers before we trust it.
    return this.svgSanitizer.trustSvg(svg);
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
