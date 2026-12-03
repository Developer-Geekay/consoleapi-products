export type StatusKind = 'live' | 'beta' | 'pipeline';
export type CardFrame = 'panel' | 'glass' | 'wire' | 'console';
export type CardFx = 'sweep' | 'glow' | 'none';
export type CardIcon = 'server' | 'layers' | 'shield' | 'orb' | 'play' | 'clock';

export interface SpecRow {
  k: string;
  v: string;
}

/** Per-product card appearance, edited in the backoffice. */
export interface CardConfig {
  code: string;
  icon: CardIcon;
  accent: string;
  frame: CardFrame;
  fx: CardFx;
  grid: boolean;
  showSpecs: boolean;
  specs: SpecRow[];
  showMaturity: boolean;
  maturity: number;
}

export interface DetailModule {
  title: string;
  description: string;
  items: string[];
}

export interface DetailStep {
  title: string;
  description: string;
}

/** Optional content for the product's own page (/products/:slug). Empty sections are not rendered. */
export interface ProductDetail {
  headline?: string;
  /** Part of the headline shown with the gradient. */
  headlineAccent?: string;
  lead?: string;
  facts?: SpecRow[];
  /** Screenshot shown in a window frame. */
  image?: string;
  modules?: DetailModule[];
  steps?: DetailStep[];
  /** Terminal output lines; a leading ">" marks a command, a leading "ok" a success line. */
  log?: string[];
}

export interface ProductData {
  _id?: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  status: string;
  statusKind?: StatusKind;
  iconSvg?: string;
  iconPath?: string;
  tags: string[];
  keywords?: string[];
  platformMeta: string;
  link: string;
  linkText: string;
  /** Legacy theme class, used as the fallback look when `card` is not set. */
  cardStyleClass: string;
  card?: Partial<CardConfig>;
  detail?: ProductDetail;
  /** Visible on the public site. */
  isFeatured?: boolean;
  order?: number;
}

export interface Counts {
  all: number;
  extension: number;
  cloud: number;
  ai: number;
}

export interface PrincipleData {
  title: string;
  description: string;
  iconSvg?: string;
  iconColor?: string;
}
