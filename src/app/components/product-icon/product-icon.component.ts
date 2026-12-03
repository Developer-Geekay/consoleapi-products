import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { SafeHtml } from '@angular/platform-browser';
import { ProductData } from '../../core/models/product.model';
import { resolveCard } from '../../core/models/card-config';
import { SvgSanitizerService } from '../../core/services/svg-sanitizer.service';

/** A product's icon: uploaded image first, then custom SVG, then the configured glyph. */
@Component({
  selector: 'app-product-icon',
  imports: [NgOptimizedImage],
  templateUrl: './product-icon.component.html',
  styleUrl: './product-icon.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductIconComponent {
  readonly product = input.required<ProductData>();
  readonly size = input(24);

  private readonly svgSanitizer = inject(SvgSanitizerService);
  protected readonly imgError = signal(false);

  protected readonly glyph = computed(() => resolveCard(this.product()).icon);
  protected readonly showImage = computed(() => !!this.product().iconPath && !this.imgError());
  protected readonly imageSize = computed(() => this.size() + 4);

  protected readonly customSvg = computed<SafeHtml | null>(() => {
    const svg = this.product().iconSvg;
    // iconSvg is API-writable; DOMPurify strips scripts/handlers before we trust it.
    return svg ? this.svgSanitizer.trustSvg(svg) : null;
  });
}
