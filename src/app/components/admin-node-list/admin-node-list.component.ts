import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { AdminDraft } from '../../core/models/admin-draft';
import { resolveCard, resolveStatusKind } from '../../core/models/card-config';

export interface MoveEvent {
  uid: string;
  direction: -1 | 1;
}

@Component({
  selector: 'app-admin-node-list',
  templateUrl: './admin-node-list.component.html',
  styleUrl: './admin-node-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNodeListComponent {
  readonly drafts = input.required<AdminDraft[]>();
  readonly selectedUid = input.required<string>();
  readonly dirtyUids = input.required<ReadonlySet<string>>();

  readonly select = output<string>();
  readonly move = output<MoveEvent>();
  readonly toggleVisible = output<string>();
  readonly add = output<void>();

  protected readonly rows = computed(() =>
    this.drafts().map((d) => ({
      uid: d.uid,
      title: d.title,
      code: resolveCard(d).code,
      accent: resolveCard(d).accent,
      visible: d.isFeatured !== false,
      state: d.isFeatured === false ? 'hidden' : resolveStatusKind(d),
      dirty: this.dirtyUids().has(d.uid),
    })),
  );

  protected readonly visibleCount = computed(() => this.rows().filter((r) => r.visible).length);
}
