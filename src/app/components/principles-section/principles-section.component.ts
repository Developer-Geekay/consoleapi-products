import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SafeHtml } from '@angular/platform-browser';
import { PrincipleData } from '../../core/models/product.model';
import { SvgSanitizerService } from '../../core/services/svg-sanitizer.service';

@Component({
  selector: 'app-principles-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './principles-section.component.html',
  styleUrl: './principles-section.component.css'
})
export class PrinciplesSectionComponent {
  @Input() principles?: PrincipleData[];

  private svgSanitizer = inject(SvgSanitizerService);

  defaultPrinciples: PrincipleData[] = [
    {
      title: "100% Local & Self-Hosted Control",
      description:
        "All tools run locally inside your browser tab or on your self-hosted infrastructure. Zero external tracking, analytics, or telemetry.",
      iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    },
    {
      title: "Zero Overhead Performance",
      description:
        "Built using native Chrome APIs, clean CDP protocol hooks, and lightweight Linux binaries to keep your workstation fast.",
      iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`,
    },
    {
      title: "Developer UX First",
      description:
        "Refined dark-mode default, instant search indexing, keyboard accessibility, and clean visual cards designed for long coding sessions.",
      iconSvg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line></svg>`,
    },
  ];

  getPrinciples(): PrincipleData[] {
    return this.principles && this.principles.length > 0 ? this.principles : this.defaultPrinciples;
  }

  getSanitizedSvg(svg: string): SafeHtml {
    // iconSvg is API-writable; DOMPurify strips scripts/handlers before we trust it.
    return this.svgSanitizer.trustSvg(svg);
  }

  getIconBg(idx: number): string {
    if (idx === 0) return 'from-[#0284c7]/20 to-[#38bdf8]/10 border-[#38bdf8]/30';
    if (idx === 1) return 'from-[#0891b2]/20 to-[#22d3ee]/10 border-[#22d3ee]/30';
    return 'from-[#7c3aed]/20 to-[#c084fc]/10 border-[#c084fc]/30';
  }
}
