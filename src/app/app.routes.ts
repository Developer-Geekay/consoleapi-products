import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { AdminLoginComponent } from './pages/admin-login/admin-login.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { OutsystemsDevtoolComponent } from './pages/outsystems-devtool/outsystems-devtool.component';
import { HostpanelPageComponent } from "./pages/hostpanel-page/hostpanel-page.component";
import { LocaltubePageComponent } from "./pages/localtube-page/localtube-page.component";
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  // Generic product page, driven by the product's `detail` content. The bespoke pages below keep their own routes.
  { path: 'products/:slug', component: ProductDetailComponent },
  { path: 'extensions/outsystems-devtool', component: OutsystemsDevtoolComponent },
  { path: "apps/hostpanel", component: HostpanelPageComponent },
  { path: "apps/localtube", component: LocaltubePageComponent },
  { path: 'admin/login', component: AdminLoginComponent },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];
