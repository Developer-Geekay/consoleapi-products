import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ProductService } from '../../core/services/product.service';
import { AuthService } from '../../core/services/auth.service';
import { AdminDraft, createDraft, fromProduct, toPayload } from '../../core/models/admin-draft';
import { AdminNodeListComponent, MoveEvent } from '../../components/admin-node-list/admin-node-list.component';
import { AdminNodeEditorComponent } from '../../components/admin-node-editor/admin-node-editor.component';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { AdminAnalyticsComponent } from '../../components/admin-analytics/admin-analytics.component';

interface Notice {
  type: 'success' | 'error';
  text: string;
}

/** Comparable form of every draft; `order` always follows list position. */
function snapshot(drafts: AdminDraft[]): Map<string, string> {
  return new Map(drafts.map((d, i) => [d.uid, JSON.stringify({ ...d, order: i + 1 })]));
}

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, AdminNodeListComponent, AdminNodeEditorComponent, ProductCardComponent, AdminAnalyticsComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardComponent implements OnInit {
  protected readonly productService = inject(ProductService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly view = signal<'nodes' | 'analytics'>('nodes');
  protected readonly drafts = signal<AdminDraft[]>([]);
  private readonly baseline = signal<AdminDraft[]>([]);
  protected readonly selectedUid = signal('');
  protected readonly revision = signal(0);
  protected readonly previewHover = signal(false);
  protected readonly previewMobile = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly notice = signal<Notice | null>(null);
  private newCounter = 0;

  protected readonly selected = computed<AdminDraft | undefined>(
    () => this.drafts().find((d) => d.uid === this.selectedUid()) ?? this.drafts()[0],
  );

  protected readonly dirtyUids = computed<ReadonlySet<string>>(() => {
    const base = snapshot(this.baseline());
    const dirty = new Set<string>();
    snapshot(this.drafts()).forEach((json, uid) => {
      if (base.get(uid) !== json) dirty.add(uid);
    });
    return dirty;
  });

  protected readonly isDirty = computed(() => this.dirtyUids().size > 0);

  protected readonly payload = computed(() => {
    const draft = this.selected();
    if (!draft) return '';
    const order = this.drafts().indexOf(draft) + 1;
    return JSON.stringify(toPayload({ ...draft, order }), null, 2);
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(keepIndex = 0): void {
    this.productService.fetchProducts(true).subscribe(() => {
      const list = [...this.productService.products()]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(fromProduct);
      this.drafts.set(list);
      this.baseline.set(structuredClone(list));
      this.selectedUid.set(list[Math.min(keepIndex, list.length - 1)]?.uid ?? '');
      this.revision.update((n) => n + 1);
    });
  }

  protected handleLogout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/admin/login']);
    });
  }

  protected onChanged(patch: Partial<AdminDraft>): void {
    const uid = this.selectedUid() || this.drafts()[0]?.uid;
    this.drafts.update((list) =>
      list.map((d) =>
        d.uid === uid ? { ...d, ...patch, card: { ...d.card, ...patch.card }, detail: { ...d.detail, ...patch.detail } } : d,
      ),
    );
  }

  protected onSelect(uid: string): void {
    this.selectedUid.set(uid);
  }

  protected onMove(event: MoveEvent): void {
    this.drafts.update((list) => {
      const from = list.findIndex((d) => d.uid === event.uid);
      const to = from + event.direction;
      if (from < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  protected onToggleVisible(uid: string): void {
    this.drafts.update((list) => list.map((d) => (d.uid === uid ? { ...d, isFeatured: d.isFeatured === false } : d)));
  }

  protected onAdd(): void {
    const draft = createDraft(`new-${++this.newCounter}`, this.drafts().length + 1);
    this.drafts.update((list) => [...list, draft]);
    this.selectedUid.set(draft.uid);
  }

  protected onDiscard(): void {
    this.drafts.set(structuredClone(this.baseline()));
    this.revision.update((n) => n + 1);
    this.notice.set(null);
  }

  protected onDelete(): void {
    const draft = this.selected();
    if (!draft || !confirm(`Are you sure you want to delete "${draft.title}"?`)) return;

    const index = this.drafts().indexOf(draft);
    const removeLocally = () => {
      this.drafts.update((list) => list.filter((d) => d.uid !== draft.uid));
      this.baseline.update((list) => list.filter((d) => d.uid !== draft.uid));
      this.selectedUid.set(this.drafts()[Math.max(0, index - 1)]?.uid ?? '');
      this.revision.update((n) => n + 1);
    };

    if (!draft._id) {
      removeLocally();
      return;
    }
    this.productService.deleteProduct(draft._id).subscribe({
      next: (res) => {
        if (res.success) {
          removeLocally();
          this.notice.set({ type: 'success', text: `"${draft.title}" deleted.` });
        } else {
          this.notice.set({ type: 'error', text: res.error || 'Delete failed' });
        }
      },
      error: () => this.notice.set({ type: 'error', text: 'Delete failed' }),
    });
  }

  protected onPublish(): void {
    const list = this.drafts();
    const invalid = list.find((d) => !d.title.trim() || !d.description.trim());
    if (invalid) {
      this.selectedUid.set(invalid.uid);
      this.notice.set({ type: 'error', text: `"${invalid.title || 'Untitled'}" needs a title and a description.` });
      return;
    }

    const dirty = this.dirtyUids();
    const requests = list
      .map((draft, i) => ({ draft, order: i + 1 }))
      .filter(({ draft }) => dirty.has(draft.uid))
      .map(({ draft, order }) => {
        const payload = toPayload({ ...draft, order });
        return draft._id
          ? this.productService.updateProduct(draft._id, payload)
          : this.productService.createProduct(payload);
      });
    if (!requests.length) return;

    this.isSaving.set(true);
    this.notice.set(null);
    const current = this.selected();
    const keepIndex = current ? Math.max(0, list.indexOf(current)) : 0;

    forkJoin(requests).subscribe({
      next: (results) => {
        this.isSaving.set(false);
        const failed = results.find((r) => !r.success);
        if (failed) {
          this.notice.set({ type: 'error', text: failed.error || 'Some changes could not be saved' });
          return;
        }
        this.notice.set({ type: 'success', text: `Published ${results.length} change${results.length === 1 ? '' : 's'}.` });
        this.load(keepIndex);
      },
      error: (err) => {
        this.isSaving.set(false);
        this.notice.set({ type: 'error', text: err?.error?.error || 'Publishing failed' });
      },
    });
  }
}
