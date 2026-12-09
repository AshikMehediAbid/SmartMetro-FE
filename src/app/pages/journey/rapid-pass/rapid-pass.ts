import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import {
  RapidPassQrResponse,
  TicketService,
} from '../../../core/services/ticket/ticket-service';
import { PaymentFor, WalletService } from '../../../core/services/Wallet/wallet-service';

/**
 * The gate refuses a RapidPass entry when the wallet balance is below the minimum fare
 * (SmartMetroService ScannerService). Passengers cannot read that setting
 * (/api/admin/settings is admin-only), so this mirrors the seeded MinimumFare of ৳20.
 * Keep it in step with the admin "Minimum Fare" setting.
 */
export const RAPID_PASS_MINIMUM_BALANCE = 20;

const PLACEHOLDER_QR_SIZE = 25;

@Component({
  selector: 'app-rapid-pass',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './rapid-pass.html',
  styleUrl: './rapid-pass.css',
})
export class RapidPass {
  private ticketService = inject(TicketService);
  private walletService = inject(WalletService);

  readonly minimumBalance = RAPID_PASS_MINIMUM_BALANCE;
  /** Router state that opens the payment-option page as a wallet top-up. */
  readonly rechargeState = { paymentFor: PaymentFor.WalletRecharge };
  readonly placeholderSize = PLACEHOLDER_QR_SIZE;
  readonly placeholderCells = buildPlaceholderQrCells(PLACEHOLDER_QR_SIZE);
  readonly placeholderFinders = [
    { x: 0, y: 0 },
    { x: PLACEHOLDER_QR_SIZE - 7, y: 0 },
    { x: 0, y: PLACEHOLDER_QR_SIZE - 7 },
  ];

  qrCode = signal<string | null>(null);
  balance = signal<number | null>(null);
  lowBalance = signal(false);
  loading = signal(true);
  refreshing = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.loadRapidPassQr();
  }

  /** Checks the wallet first, and only fetches the QR when the balance is enough to enter. */
  loadRapidPassQr(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.lowBalance.set(false);

    this.walletService
      .getBalance()
      .pipe(
        map((balance) => (Number.isFinite(Number(balance)) ? Number(balance) : null)),
        // If the balance cannot be read, still show the QR: the gate checks the balance anyway.
        catchError((error) => {
          console.error('Failed to load wallet balance', error);
          return of(null);
        }),
      )
      .subscribe((balance) => {
        this.balance.set(balance);

        if (balance !== null && balance < RAPID_PASS_MINIMUM_BALANCE) {
          this.qrCode.set(null);
          this.lowBalance.set(true);
          this.loading.set(false);
          return;
        }

        this.fetchQr();
      });
  }

  refreshRapidPassQr(): void {
    if (this.refreshing()) {
      return;
    }

    this.refreshing.set(true);
    this.errorMessage.set('');

    this.ticketService.updateRapidPassQr().subscribe({
      next: (response) => {
        this.qrCode.set(this.extractQrCode(response));
        this.refreshing.set(false);
      },
      error: (error) => {
        console.error('Failed to refresh RapidPass QR', error);
        this.refreshing.set(false);
        this.errorMessage.set('Failed to refresh your RapidPass QR.');
      },
    });
  }

  private fetchQr(): void {
    this.ticketService.getRapidPassQr().subscribe({
      next: (response) => {
        this.qrCode.set(this.extractQrCode(response));
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to load RapidPass QR', error);
        this.loading.set(false);
        this.errorMessage.set('Failed to load your RapidPass QR.');
      },
    });
  }

  private extractQrCode(response: RapidPassQrResponse | string): string | null {
    if (typeof response === 'string') {
      return response;
    }

    if (response.qrCode) {
      return response.qrCode;
    }

    if (typeof response.data === 'string') {
      return response.data;
    }

    return response.data?.qrCode ?? null;
  }
}

/**
 * Dark cells of a decorative, QR-like pattern shown blurred while the real QR is locked.
 * It encodes nothing. The three corner finder squares are drawn separately.
 */
function buildPlaceholderQrCells(size: number): { x: number; y: number }[] {
  let seed = 20261209;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const inFinderArea = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);

  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inFinderArea(x, y) && random() < 0.48) {
        cells.push({ x, y });
      }
    }
  }
  return cells;
}
