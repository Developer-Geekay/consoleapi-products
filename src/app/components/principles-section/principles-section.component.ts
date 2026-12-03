import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SafeHtml } from '@angular/platform-browser';
import { PrincipleData } from '../../core/models/product.model';
import { SvgSanitizerService } from '../../core/services/svg-sanitizer.service';

const ACCENTS = ['#5ee7ff', '#4d8dff', '#b18cff'] as const;

const DEFAULT_PRINCIPLES: PrincipleData[] = [
  {
    title: '100% Local & Self-Hosted Control',
    description:
      'All tools run locally inside your browser tab or on your self-hosted infrastructure. Zero external tracking, analytics, or telemetry.',
    iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
  },
  {
    title: 'Zero Overhead Performance',
    description:
      'Built using native Chrome APIs, clean CDP protocol hooks, and lightweight Linux binaries to keep your workstation fast.',
    iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`,
  },
  {
    title: 'Developer UX First',
    description:
      'Refined dark-mode default, instant search indexing, keyboard accessibility, and clean visual cards designed for long coding sessions.',
    iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line></svg>`,
  },
];

@Component({
  selector: 'app-principles-section',
  templateUrl: './principles-section.component.html',
  styleUrl: './principles-section.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrinciplesSectionComponent {
  readonly principles = input<PrincipleData[] | undefined>();

  private readonly svgSanitizer = inject(SvgSanitizerService);

  protected readonly items = computed(() => {
    const list = this.principles();
    const source = list && list.length ? list : DEFAULT_PRINCIPLES;
    return source.map((p, i) => ({
      ...p,
      accent: ACCENTS[i % ACCENTS.length],
      // iconSvg is API-writable; DOMPurify strips scripts/handlers before we trust it.
      icon: p.iconSvg ? (this.svgSanitizer.trustSvg(p.iconSvg) as SafeHtml) : null,
    }));
  });
}
