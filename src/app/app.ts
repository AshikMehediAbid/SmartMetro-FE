import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth/auth-service';
import { ToastComponent } from './shared/widgets/toast/toast';
import { Login } from './pages/auth/login/login';
import { Register } from './pages/auth/register/register';
import { Navbar } from './shared/widgets/navbar/navbar';
import { Footer } from './shared/widgets/footer/footer';
import { Swipe } from './shared/directives/swipe';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastComponent, Login, Register, Navbar, Footer, Swipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(document:keydown.escape)': 'closeMobileMenu()' },
})
export class App {
  protected readonly title = signal('SmartMetro-FE');
  /** Desktop only: the sidebar sits beside the page, or is hidden. */
  protected sidebarOpened = signal(true);
  /** Small screens only: the sidebar slides over the page. */
  protected mobileMenuOpen = signal(false);

  /** Same breakpoint as app.css. */
  private readonly smallScreenQuery = window.matchMedia?.('(max-width: 768px)');
  private readonly smallScreen = signal(this.smallScreenQuery?.matches ?? false);
  protected readonly menuOpen = computed(() =>
    this.smallScreen() ? this.mobileMenuOpen() : this.sidebarOpened(),
  );

  private authService = inject(AuthService);
  protected router = inject(Router);
  protected isAdmin = signal(false);
  protected isLoggedIn = signal(false);


  ngOnInit(): void {
    this.updateUserState();

    this.smallScreenQuery?.addEventListener('change', (event) => {
      this.smallScreen.set(event.matches);
      this.closeMobileMenu();
    });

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

  protected toggleMenu(): void {
    const menu = this.smallScreen() ? this.mobileMenuOpen : this.sidebarOpened;
    menu.update((opened) => !opened);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected onSwipeRight(): void {
    if (this.isLoggedIn() && this.smallScreen()) {
      this.mobileMenuOpen.set(true);
    }
  }

  protected onStationManagement(): void {
    this.router.navigate(['/stations']);
  }
}
