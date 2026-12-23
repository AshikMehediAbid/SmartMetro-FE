import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Register } from './register';
import { RegisterModalService } from '../../../core/services/register-modal/register-modal-service';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should only allow registering once every field is filled', () => {
    const filled = {
      name: 'Test User',
      email: 'test@example.com',
      phoneNumber: '01712345678',
      password: 'abc123',
      confirmPassword: 'abc123',
    };
    component.registerObj.set(filled);
    expect(component.canRegister()).toBe(true);

    for (const field of Object.keys(filled)) {
      component.registerObj.set({ ...filled, [field]: '' });
      expect(component.canRegister(), `empty ${field}`).toBe(false);
    }

    for (const email of ['abc', 'abc@', 'abc@example', '@example.com']) {
      component.registerObj.set({ ...filled, email });
      expect(component.canRegister(), email).toBe(false);
    }

    component.registerObj.set({ ...filled, password: '12345', confirmPassword: '12345' });
    expect(component.canRegister(), 'short password').toBe(false);

    component.registerObj.set({ ...filled, name: '   ' });
    expect(component.canRegister(), 'blank name').toBe(false);

    component.registerObj.set({ ...filled, confirmPassword: 'other' });
    expect(component.canRegister(), 'different passwords').toBe(false);
  });

  it('should explain a wrong email or short password after leaving the field', async () => {
    TestBed.inject(RegisterModalService).open();
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const errors = () => [...page.querySelectorAll('.field-error')].map((el) => el.textContent);
    const send = async (id: string, event: string, value?: string) => {
      const input = page.querySelector<HTMLInputElement>(id)!;
      input.value = value ?? input.value;
      input.dispatchEvent(new Event(event));
      await fixture.whenStable();
    };

    await send('#email', 'input', 'abc');
    await send('#password', 'input', '12345');
    expect(errors()).toEqual([]);

    await send('#email', 'blur');
    await send('#password', 'blur');
    expect(errors()).toEqual(['Enter a valid email address.', 'Must be at least 6 characters.']);

    await send('#email', 'input', 'abc@example.com');
    await send('#password', 'input', '123456');
    expect(errors()).toEqual([]);
  });

  it('should only accept a phone number of 11 digits starting with 01', async () => {
    TestBed.inject(RegisterModalService).open();
    component.registerObj.set({
      name: 'Test User',
      email: 'test@example.com',
      phoneNumber: '',
      password: 'abc123',
      confirmPassword: 'abc123',
    });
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
