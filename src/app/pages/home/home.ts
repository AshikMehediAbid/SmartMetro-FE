import { Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth/auth-service';

@Component({
  selector: 'app-home',
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  router = inject(Router);
  private _authService = inject(AuthService);
  isLogin = signal<boolean>(false);
  userName = signal<string>('');

  constructor() {
    // Login and sign out do not recreate this page, so refresh after each navigation.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.loadUserName());
  }

  ngOnInit() {
    this.loadUserName();
  }

  private loadUserName(): void {
    const loggedIn = this._authService.isLoggedIn();
    this.isLogin.set(loggedIn);

    if (!loggedIn) {
      this.userName.set('');
      return;
    }

    const profile = this._authService.getDisplayProfile();
    this.userName.set(profile?.name || profile?.email || 'Profile');
  }

  onLoginClick() {
    this.router.navigate(['/login']);
  }

  onRegisterClick() {
    this.router.navigateByUrl('/register');
  }

  onDashboardClick(): void {
    this.router.navigate(['/dashboard']);
  }

  onBuyTicketClick(): void {
    this.router.navigate(['/ticket-purchase']);
  }

  onTicketsClick(): void {
    this.router.navigate(['/tickets']);
  }

  onFareClick(): void {
    this.router.navigate(['/distance&fare']);
  }
}
