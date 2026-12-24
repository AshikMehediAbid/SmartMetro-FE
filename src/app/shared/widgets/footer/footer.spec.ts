import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Footer } from './footer';

describe('Footer', () => {
  let fixture: ComponentFixture<Footer>;

  const linkTargets = () =>
    Object.fromEntries(
      Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('nav a'),
      ).map((link) => [link.textContent?.trim(), link.getAttribute('href')]),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Footer);
  });

  it('sends signed-out visitors to sign in for ticket pages', async () => {
    await fixture.whenStable();

    expect(linkTargets()).toEqual({
      'Buy a ticket': '/login',
      'Check fare': '/distance&fare',
      'My QR tickets': '/login',
      'My Rapid Pass QR': '/login',
      'Sign in': '/login',
      'Create account': '/register',
    });
  });

  it('links signed-in users straight to their pages', async () => {
    fixture.componentRef.setInput('loggedIn', true);
    await fixture.whenStable();

    expect(linkTargets()).toEqual({
      'Buy a ticket': '/ticket-purchase',
      'Check fare': '/distance&fare',
      'My QR tickets': '/tickets',
      'My Rapid Pass QR': '/rapid-pass',
      Dashboard: '/dashboard',
      'My journeys': '/journeys',
      Profile: '/user-profile',
    });
  });
});
