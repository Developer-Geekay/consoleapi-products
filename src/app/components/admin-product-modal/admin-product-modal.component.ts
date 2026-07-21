import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductData } from '../../core/models/product.model';

@Component({
  selector: 'app-admin-product-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-product-modal.component.html',
  styleUrl: './admin-product-modal.component.css'
})
export class AdminProductModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() initialData: ProductData | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<Partial<ProductData>>();

  formData: Partial<ProductData> = {
    title: '',
    slug: '',
    description: '',
    category: 'cloud',
    status: 'v1.0.0 Live',
    platformMeta: 'Chrome Extension',
    link: '#',
    linkText: 'Explore Product',
    cardStyleClass: 'card-hostpanel',
    tags: [],
    keywords: [],
    iconSvg: '',
    iconPath: '',
    order: 1,
  };

  tagsInput = '';
  isSubmitting = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialData']) {
      if (this.initialData) {
        this.formData = { ...this.initialData };
        this.tagsInput = this.initialData.tags ? this.initialData.tags.join(', ') : '';
      } else {
        this.resetForm();
      }
    }
  }

  resetForm() {
    this.formData = {
      title: '',
      slug: '',
      description: '',
      category: 'cloud',
      status: 'v1.0.0 Live',
      platformMeta: 'Chrome Extension',
      link: '#',
      linkText: 'Explore Product',
      cardStyleClass: 'card-hostpanel',
      tags: [],
      keywords: [],
      iconSvg: '',
      iconPath: '',
      order: 1,
    };
    this.tagsInput = '';
  }

  closeModal() {
    this.close.emit();
  }

  onSubmit() {
    this.isSubmitting = true;
    const processedTags = this.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    this.save.emit({
      ...this.formData,
      tags: processedTags,
    });
    this.isSubmitting = false;
    this.closeModal();
  }
}
