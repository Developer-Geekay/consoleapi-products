import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AdminDraft,
  FACT_ROW_COUNT,
  SPEC_ROW_COUNT,
  formatModules,
  formatSteps,
  parseLog,
  parseModules,
  parseSteps,
} from '../../core/models/admin-draft';
import { ACCENT_PRESETS, CARD_ICONS, isHexColor, resolveCard, resolveStatusKind } from '../../core/models/card-config';
import { CardFrame, CardFx, CardIcon, StatusKind } from '../../core/models/product.model';

type EditorTab = 'content' | 'appearance' | 'data' | 'detail' | 'publishing';

const TABS: readonly { id: EditorTab; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'data', label: 'Data' },
  { id: 'detail', label: 'Detail page' },
  { id: 'publishing', label: 'Publishing' },
];

const FRAMES: readonly { id: CardFrame; label: string; note: string }[] = [
  { id: 'panel', label: 'Panel', note: 'Hairline border, accent edge, corner ticks.' },
  { id: 'glass', label: 'Glass', note: 'Frosted, rounded, circular icon.' },
  { id: 'wire', label: 'Wireframe', note: 'Dashed outline, no fill.' },
  { id: 'console', label: 'Console', note: 'Sharp corners, accent on the left edge.' },
];

const FX_OPTIONS: readonly { id: CardFx; label: string }[] = [
  { id: 'sweep', label: 'Scan sweep' },
  { id: 'glow', label: 'Glow' },
  { id: 'none', label: 'None' },
];

function buildForm(fb: NonNullableFormBuilder) {
  return fb.group({
    title: ['', Validators.required],
    code: [''],
    platformMeta: [''],
    category: ['cloud'],
    description: ['', Validators.required],
    tagsText: [''],
    status: [''],
    statusKind: ['live' as StatusKind],
    icon: ['server' as CardIcon],
    accent: ['#5ee7ff'],
    frame: ['panel' as CardFrame],
    fx: ['sweep' as CardFx],
    grid: [true],
    showSpecs: [true],
    specs: fb.array(
      Array.from({ length: SPEC_ROW_COUNT }, () => fb.group({ k: [''], v: [''] })),
    ),
    showMaturity: [true],
    maturity: [3],
    link: [''],
    linkText: [''],
    visible: [true],
    detailHeadline: [''],
    detailAccent: [''],
    detailLead: [''],
    detailImage: [''],
    detailFacts: fb.array(
      Array.from({ length: FACT_ROW_COUNT }, () => fb.group({ k: [''], v: [''] })),
    ),
    detailModules: [''],
    detailSteps: [''],
    detailLog: [''],
  });
}

type NodeForm = ReturnType<typeof buildForm>;
type NodeFormValue = ReturnType<NodeForm['getRawValue']>;

@Component({
  selector: 'app-admin-node-editor',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-node-editor.component.html',
  styleUrl: './admin-node-editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNodeEditorComponent {
  readonly draft = input.required<AdminDraft>();
  /** Bumped by the dashboard when drafts are reset, so the form reloads. */
  readonly revision = input(0);

  readonly changed = output<Partial<AdminDraft>>();
  readonly remove = output<void>();

  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly tabs = TABS;
  protected readonly frames = FRAMES;
  protected readonly fxOptions = FX_OPTIONS;
  protected readonly icons = CARD_ICONS;
  protected readonly accents = ACCENT_PRESETS;
  protected readonly levels = [1, 2, 3, 4, 5] as const;
  protected readonly tab = signal<EditorTab>('content');

  protected readonly form = buildForm(this.fb);

  /** Mirrors the form so OnPush templates can read it reactively. */
  protected readonly values = signal(this.form.getRawValue());

  private loadedUid = '';
  private loadedRevision = -1;

  constructor() {
    effect(() => {
      const draft = this.draft();
      const revision = this.revision();
      untracked(() => this.syncFromDraft(draft, revision));
    });

    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const value = this.form.getRawValue();
      this.values.set(value);
      this.changed.emit(this.toPatch(value));
    });
  }

  protected pick(patch: Partial<NodeFormValue>): void {
    this.form.patchValue(patch);
  }

  protected accentInvalid(): boolean {
    return !isHexColor(this.values().accent);
  }

  private syncFromDraft(draft: AdminDraft, revision: number): void {
    if (draft.uid !== this.loadedUid || revision !== this.loadedRevision) {
      this.loadedUid = draft.uid;
      this.loadedRevision = revision;
      this.form.reset(this.toFormValue(draft), { emitEvent: false });
      this.values.set(this.form.getRawValue());
      return;
    }
    // Visibility can also change from the node list while this node is open.
    const visible = draft.isFeatured !== false;
    if (this.form.controls.visible.value !== visible) {
      this.form.controls.visible.setValue(visible, { emitEvent: false });
      this.values.set(this.form.getRawValue());
    }
  }

  private toFormValue(draft: AdminDraft) {
    const card = resolveCard(draft);
    const specs = card.specs.map((row) => ({ ...row }));
    while (specs.length < SPEC_ROW_COUNT) specs.push({ k: '', v: '' });
    const facts = (draft.detail?.facts ?? []).map((row) => ({ ...row }));
    while (facts.length < FACT_ROW_COUNT) facts.push({ k: '', v: '' });
    return {
      title: draft.title,
      code: card.code,
      platformMeta: draft.platformMeta ?? '',
      category: draft.category,
      description: draft.description,
      tagsText: (draft.tags ?? []).join(', '),
      status: draft.status,
      statusKind: resolveStatusKind(draft),
      icon: card.icon,
      accent: card.accent,
      frame: card.frame,
      fx: card.fx,
      grid: card.grid,
      showSpecs: card.showSpecs,
      specs: specs.slice(0, SPEC_ROW_COUNT),
      showMaturity: card.showMaturity,
      maturity: card.maturity,
      link: draft.link,
      linkText: draft.linkText,
      visible: draft.isFeatured !== false,
      detailHeadline: draft.detail?.headline ?? '',
      detailAccent: draft.detail?.headlineAccent ?? '',
      detailLead: draft.detail?.lead ?? '',
      detailImage: draft.detail?.image ?? '',
      detailFacts: facts.slice(0, FACT_ROW_COUNT),
      detailModules: formatModules(draft.detail?.modules),
      detailSteps: formatSteps(draft.detail?.steps),
      detailLog: (draft.detail?.log ?? []).join('\n'),
    };
  }

  private toPatch(v: NodeFormValue): Partial<AdminDraft> {
    const draft = this.draft();
    const current = resolveCard(draft);
    return {
      title: v.title,
      platformMeta: v.platformMeta,
      category: v.category,
      description: v.description,
      tags: v.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      status: v.status,
      statusKind: v.statusKind,
      link: v.link,
      linkText: v.linkText,
      isFeatured: v.visible,
      card: {
        code: v.code,
        icon: v.icon,
        // An invalid hex keeps the last good colour instead of breaking the card.
        accent: isHexColor(v.accent) ? v.accent : current.accent,
        frame: v.frame,
        fx: v.fx,
        grid: v.grid,
        showSpecs: v.showSpecs,
        specs: v.specs.map((row) => ({ ...row })),
        showMaturity: v.showMaturity,
        maturity: v.maturity,
      },
      detail: {
        headline: v.detailHeadline,
        headlineAccent: v.detailAccent,
        lead: v.detailLead,
        image: v.detailImage,
        facts: v.detailFacts.map((row) => ({ ...row })),
        modules: parseModules(v.detailModules),
        steps: parseSteps(v.detailSteps),
        log: parseLog(v.detailLog),
      },
    };
  }
}
