import { Component, inject, input, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { catchError, filter, map, of, Subject, switchMap } from 'rxjs';
import { AuthService } from '../../../core/services/auth/auth-service';
import { KeycloakService } from '../../../core/services/keycloak/keycloak-service';
import { ToastService } from '../../../core/services/toast/toast-service';
import { WalletService } from '../../../core/services/Wallet/wallet-service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly keycloakService = inject(KeycloakService);
  private readonly toastService = inject(ToastService);
  private readonly walletService = inject(WalletService);
  private readonly balanceRefresh$ = new Subject<boolean>();

  /** Whether the sidebar is open on small screens; the app shell owns this state. */
  readonly menuOpen = input(false);
  readonly menuToggle = output<void>();

  readonly isLogin = signal(false);
  readonly userName = signal('');
  /** Wallet balance in taka, or null while unknown (signed out, loading or failed). */
  readonly balance = signal<number | null>(null);

  constructor() {
    // switchMap drops an older balance request when a newer navigation asks again.
    this.balanceRefresh$
      .pipe(
        switchMap((loggedIn) =>
          loggedIn
            ? this.walletService.getBalance().pipe(
                map((balance) => (Number.isFinite(Number(balance)) ? Number(balance) : null)),
                catchError(() => of(null)),
              )
            : of(null),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((balance) => this.balance.set(balance));

    this.loadUser();

    // Login and sign out both end with a navigation, so this keeps the navbar current.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.loadUser());
  }

  onLoginClick(): void {
    this.router.navigateByUrl('/login');
  }

  onRegisterClick(): void {
    this.router.navigateByUrl('/register');
  }

  onProfileClick(): void {
    this.router.navigateByUrl('/user-profile');
  }

  async onLogoutClick(): Promise<void> {
    if (this.authService.getAuthProvider() === 'keycloak') {
      try {
        // Keycloak redirects the browser to /home after signing out.
        await this.keycloakService.logout();
      } catch {
        this.toastService.error('Logout failed. Please try again.');
        this.finalizeLogout();
      }
      return;
    }

    this.authService.userLogout().subscribe({
      next: (response) => {
        if (response?.message) {
          this.toastService.success(response.message);
        }
        this.finalizeLogout();
      },
      error: (error) => {
        this.toastService.error(error.error?.message ?? 'Logout failed. Please try again.');
        this.finalizeLogout();
      },
    });
  }

  private finalizeLogout(): void {
    this.authService.clearStorage();
    // 'reload' fires NavigationEnd even if we are already on /home, so the page updates.
    this.router.navigateByUrl('/home', { onSameUrlNavigation: 'reload' });
  }

  private loadUser(): void {
    const loggedIn = this.authService.isLoggedIn();
    this.isLogin.set(loggedIn);
    // A top-up or a payment ends with a navigation, so this keeps the balance current too.
    this.balanceRefresh$.next(loggedIn);

    if (!loggedIn) {
      this.userName.set('');
      return;
    }

    const profile = this.authService.getDisplayProfile();
    this.userName.set(profile?.name || profile?.email || 'Profile');
  }
}
