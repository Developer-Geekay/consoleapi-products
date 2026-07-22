import { Injectable, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import DOMPurify from 'dompurify';

/**
 * Renders untrusted SVG markup (e.g. a product's `iconSvg`, which is writable
 * through the API) safely. DOMPurify strips scripts, event handlers and other
 * active content while keeping SVG shapes; we then mark the *cleaned* string
 * trusted so Angular's own sanitizer does not additionally scrub the <svg>.
 */
@Injectable({ providedIn: 'root' })
export class SvgSanitizerService {
  private sanitizer = inject(DomSanitizer);

  trustSvg(raw: string | null | undefined): SafeHtml {
    const clean = DOMPurify.sanitize(raw ?? '', {
      USE_PROFILES: { svg: true, svgFilters: true },
    });
    return this.sanitizer.bypassSecurityTrustHtml(clean);
  }
}
