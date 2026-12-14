import { Component, inject, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth/auth-service';
import { ToastComponent } from './shared/widgets/toast/toast';
import { Login } from './pages/auth/login/login';
import { Register } from './pages/auth/register/register';
import { Navbar } from './shared/widgets/navbar/navbar';
import { Swipe } from './shared/directives/swipe';

@Component({
  selector: 'app-root',
  imports: [NgIf, RouterOutlet, RouterLink, RouterLinkActive, ToastComponent, Login, Register, Navbar, Swipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown.escape)': 'closeMobileMenu()' },
})
export class App {
  protected readonly title = signal('SmartMetro-FE');
  /** Desktop only: full sidebar or collapsed strip. */
  protected sidebarOpened = signal(true);
  /** Small screens only: the sidebar slides over the page. */
  protected mobileMenuOpen = signal(false);

  private authService = inject(AuthService);
  protected router = inject(Router);
  protected isAdmin = signal(false);
  protected isLoggedIn = signal(false);


  ngOnInit(): void {
    this.updateUserState();

    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.updateUserState();
      this.closeMobileMenu();
    });
  }

  private updateUserState(): void {
    const loggedIn = this.authService.isLoggedIn();
    this.isLoggedIn.set(loggedIn);
    this.isAdmin.set(this.authService.isAdmin());
  }

  protected toggleSidebar(): void {
    this.sidebarOpened.update((opened) => !opened);
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((opened) => !opened);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected onSwipeRight(): void {
    // Wider touch screens always show the sidebar. Same breakpoint as app.css.
    if (this.isLoggedIn() && window.matchMedia('(max-width: 768px)').matches) {
      this.mobileMenuOpen.set(true);
    }
  }

  protected onStationManagement(): void {
    this.router.navigate(['/stations']);
  }
}
