import { CardConfig, CardIcon, ProductData, ProductDetail, StatusKind } from './product.model';

export const CARD_ICONS: readonly CardIcon[] = ['server', 'layers', 'shield', 'orb', 'play', 'clock'];

export const ACCENT_PRESETS: readonly { name: string; value: string }[] = [
  { name: 'Ice cyan', value: '#5ee7ff' },
  { name: 'Android blue', value: '#4d8dff' },
  { name: 'Violet', value: '#b18cff' },
  { name: 'Alert coral', value: '#ff6b7a' },
  { name: 'Amber', value: '#ffc857' },
  { name: 'Signal green', value: '#4ade80' },
  { name: 'Ice white', value: '#e6edf6' },
  { name: 'Steel', value: '#8b98ad' },
];

/** Look of products created before cards were configurable (keyed by cardStyleClass). */
const LEGACY_LOOK: Record<string, { accent: string; icon: CardIcon }> = {
  'card-hostpanel': { accent: '#5ee7ff', icon: 'server' },
  'card-osdevtools': { accent: '#ff6b7a', icon: 'layers' },
  'card-tripwire': { accent: '#4d8dff', icon: 'shield' },
  'card-ai': { accent: '#b18cff', icon: 'orb' },
  'card-comingsoon': { accent: '#ffc857', icon: 'clock' },
  'card-localtube': { accent: '#ffc857', icon: 'play' },
};

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;

export function isHexColor(value: string | undefined): value is string {
  return !!value && HEX_COLOR.test(value);
}

export function resolveStatusKind(product: ProductData): StatusKind {
  if (product.statusKind) return product.statusKind;
  const status = (product.status || '').toLowerCase();
  if (status === 'pipeline') return 'pipeline';
  if (status.includes('beta')) return 'beta';
  return 'live';
}

/** Fills every card option so templates never deal with missing config. */
export function resolveCard(product: ProductData): CardConfig {
  const legacy = LEGACY_LOOK[product.cardStyleClass] ?? LEGACY_LOOK['card-hostpanel'];
  const card = product.card ?? {};
  const specs = (card.specs ?? []).filter((row) => row.k || row.v);

  return {
    code: card.code || `NODE//${String(product.order || 1).padStart(2, '0')}`,
    icon: card.icon ?? legacy.icon,
    accent: isHexColor(card.accent) ? card.accent : legacy.accent,
    frame: card.frame ?? 'panel',
    fx: card.fx ?? 'sweep',
    grid: card.grid ?? true,
    showSpecs: card.showSpecs ?? specs.length > 0,
    specs,
    showMaturity: card.showMaturity ?? false,
    maturity: Math.min(5, Math.max(0, card.maturity ?? 3)),
  };
}

/** True once a product has any page content, so cards only link to pages that have something to show. */
export function hasDetailContent(detail: ProductDetail | undefined): boolean {
  if (!detail) return false;
  return !!(
    detail.headline ||
    detail.lead ||
    detail.image ||
    detail.facts?.some((f) => f.k || f.v) ||
    detail.modules?.some((m) => m.title) ||
    detail.steps?.some((s) => s.title) ||
    detail.log?.length
  );
}
