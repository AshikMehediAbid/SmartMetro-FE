import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { TicketService } from '../../../core/services/ticket/ticket-service';
import { PaymentFor, WalletService } from '../../../core/services/Wallet/wallet-service';
import { RAPID_PASS_MINIMUM_BALANCE, RapidPass } from './rapid-pass';

describe('RapidPass', () => {
  let fixture: ComponentFixture<RapidPass>;
  let balance$: () => Observable<number>;
  let qrRequests: number;

  beforeEach(async () => {
    qrRequests = 0;
    balance$ = () => of(500);

    await TestBed.configureTestingModule({
      imports: [RapidPass],
      providers: [
        provideRouter([]),
        { provide: WalletService, useValue: { getBalance: () => balance$() } },
        {
          provide: TicketService,
          useValue: {
            getRapidPassQr: () => {
              qrRequests++;
              return of({ qrCode: 'data:image/png;base64,QR' });
            },
          },
        },
      ],
    }).compileComponents();
  });

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(RapidPass);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the real QR when the balance covers the minimum fare', async () => {
    balance$ = () => of(RAPID_PASS_MINIMUM_BALANCE);
    const page = await render();

    expect(qrRequests).toBe(1);
    expect(page.querySelector('img[alt="RapidPass QR code"]')?.getAttribute('src')).toBe(
      'data:image/png;base64,QR',
    );
    expect(page.textContent).not.toContain('Your wallet balance is low');
  });

  it('locks the QR and asks for a recharge when the balance is below the minimum fare', async () => {
    balance$ = () => of(RAPID_PASS_MINIMUM_BALANCE - 5);
    const page = await render();

    expect(qrRequests).toBe(0);
    expect(page.querySelector('img[alt="RapidPass QR code"]')).toBeNull();
    expect(page.querySelector('.qr-placeholder')).not.toBeNull();
    expect(page.textContent).toContain('Your wallet balance is low');
    expect(page.textContent).toContain(`৳${RAPID_PASS_MINIMUM_BALANCE}`);
    expect(page.textContent).toContain('৳15.00');

    const recharge = page.querySelector<HTMLAnchorElement>('a.recharge-button')!;
    expect(recharge.getAttribute('href')).toBe('/payment-option');
    expect(fixture.componentInstance.rechargeState).toEqual({ paymentFor: PaymentFor.WalletRecharge });
  });

  it('checks the balance again and shows the QR after a recharge', async () => {
    balance$ = () => of(0);
    const page = await render();
    expect(page.textContent).toContain('Your wallet balance is low');

    balance$ = () => of(300);
    page.querySelector<HTMLButtonElement>('.text-button')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(qrRequests).toBe(1);
    expect(page.querySelector('img[alt="RapidPass QR code"]')).not.toBeNull();
  });

  it('still shows the QR when the balance cannot be read, since the gate checks it anyway', async () => {
    balance$ = () => throwError(() => new Error('network'));
    const page = await render();

    expect(qrRequests).toBe(1);
    expect(page.querySelector('img[alt="RapidPass QR code"]')).not.toBeNull();
  });
});
