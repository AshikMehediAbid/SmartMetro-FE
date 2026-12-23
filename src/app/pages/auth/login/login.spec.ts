import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Login } from './login';
import { LoginModalService } from '../../../core/services/login-modal/login-modal-service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should only accept a phone number of 11 digits starting with 01', async () => {
    TestBed.inject(LoginModalService).open();
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const phone = page.querySelector<HTMLInputElement>('#phoneNumber')!;
    const button = page.querySelector<HTMLButtonElement>('.btn-success')!;
    const type = async (value: string) => {
      phone.value = value;
      phone.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };

    await type('017a');
    expect(page.querySelector('.field-error')?.textContent).toContain('Only numbers');
    expect(button.disabled).toBe(true);

    // Too short: blocked at once, explained after leaving the field.
    await type('0171');
    expect(page.querySelector('.field-error')).toBeNull();
    expect(button.disabled).toBe(true);
    phone.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(page.querySelector('.field-error')?.textContent).toContain('11 digits');

    await type('01712345678');
    expect(page.querySelector('.field-error')).toBeNull();
    expect(button.disabled).toBe(false);
  });
});
