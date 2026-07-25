import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-outsystems-devtool',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './outsystems-devtool.component.html',
  styleUrl: './outsystems-devtool.component.css'
})
export class OutsystemsDevtoolComponent {
  // State for active DevTools preview mockup tab
  activeTab = signal<'overview' | 'screen' | 'storage' | 'logs' | 'watchers' | 'network'>('overview');
  
  // State for mobile drawer navigation
  mobileMenuOpen = signal<boolean>(false);

  // State for copy command feedback
  copiedCommand = signal<boolean>(false);

  // Filter input state for Storage tab
  storageFilter = signal<string>('');

  selectTab(tabId: 'overview' | 'screen' | 'storage' | 'logs' | 'watchers' | 'network'): void {
    this.activeTab.set(tabId);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(val => !val);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  copyInstallCommand(): void {
    const cmd = 'chrome-extension://lnpjlokgoheakkfofcjbnkckmdnninbb';
    navigator.clipboard.writeText(cmd).then(() => {
      this.copiedCommand.set(true);
      setTimeout(() => this.copiedCommand.set(false), 2000);
    });
  }

  scrollToSection(event: Event, sectionId: string): void {
    event.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    this.mobileMenuOpen.set(false);
  }
}
