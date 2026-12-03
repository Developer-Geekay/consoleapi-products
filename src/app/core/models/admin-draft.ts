import { CardConfig, DetailModule, DetailStep, ProductData } from './product.model';
import { resolveCard } from './card-config';

/** A product being edited in the backoffice. `uid` is `_id` once saved, `new-n` before. */
export interface AdminDraft extends ProductData {
  uid: string;
}

export const SPEC_ROW_COUNT = 3;

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function createDraft(uid: string, order: number): AdminDraft {
  return {
    uid,
    title: 'New Node',
    slug: '',
    description: 'Describe this node in one or two lines.',
    category: 'cloud',
    status: 'Draft',
    statusKind: 'beta',
    tags: [],
    platformMeta: 'Platform meta',
    link: '#',
    linkText: 'Explore Product',
    cardStyleClass: 'card-hostpanel',
    isFeatured: false,
    order,
    card: {
      code: `NODE//${String(order).padStart(2, '0')}`,
      icon: 'orb',
      accent: '#5ee7ff',
      frame: 'panel',
      fx: 'sweep',
      grid: true,
      showSpecs: true,
      specs: Array.from({ length: SPEC_ROW_COUNT }, () => ({ k: 'Key', v: 'Value' })),
      showMaturity: true,
      maturity: 1,
    },
  };
}

export function fromProduct(product: ProductData): AdminDraft {
  const card = resolveCard(product);
  const specs = [...card.specs];
  while (specs.length < SPEC_ROW_COUNT) specs.push({ k: '', v: '' });
  return {
    ...product,
    uid: product._id ?? `new-${product.slug}`,
    isFeatured: product.isFeatured !== false,
    card: { ...card, specs },
  };
}

/** The document sent to POST/PUT /api/products. Empty spec rows are dropped. */
export function toPayload(draft: AdminDraft): Partial<ProductData> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { uid, _id, ...product } = draft;
  const card: Partial<CardConfig> = draft.card ?? {};
  return {
    ...product,
    slug: product.slug || slugify(product.title),
    card: { ...card, specs: (card.specs ?? []).filter((row) => row.k || row.v) },
  };
}

export const FACT_ROW_COUNT = 4;

const lines = (text: string): string[] => text.split('\n').map((l) => l.trim()).filter(Boolean);

/** One module per line: `Title | Description | item, item, item`. */
export function parseModules(text: string): DetailModule[] {
  return lines(text).map((line) => {
    const [title = '', description = '', items = ''] = line.split('|').map((p) => p.trim());
    return { title, description, items: items.split(',').map((i) => i.trim()).filter(Boolean) };
  });
}

export function formatModules(modules: DetailModule[] = []): string {
  return modules.map((m) => [m.title, m.description, m.items.join(', ')].join(' | ')).join('\n');
}

/** One step per line: `Title | Description`. */
export function parseSteps(text: string): DetailStep[] {
  return lines(text).map((line) => {
    const [title = '', description = ''] = line.split('|').map((p) => p.trim());
    return { title, description };
  });
}

export function formatSteps(steps: DetailStep[] = []): string {
  return steps.map((s) => [s.title, s.description].join(' | ')).join('\n');
}

export const parseLog = lines;
