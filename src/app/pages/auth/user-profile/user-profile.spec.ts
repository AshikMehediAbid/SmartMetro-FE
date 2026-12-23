import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserProfile } from './user-profile';

describe('UserProfile', () => {
  let component: UserProfile;
  let fixture: ComponentFixture<UserProfile>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserProfile],
    }).compileComponents();

    fixture = TestBed.createComponent(UserProfile);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not accept a new password shorter than 6 characters', async () => {
    component.userInfo.set({ name: 'Test User', email: '', phoneNumber: '', role: '' });
    component.changePasswordObj.set({ currentPassword: 'old', newPassword: '', confirmPassword: '123456' });
    component.toggleChangePasswordVisible.set(true);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const input = page.querySelector<HTMLInputElement>('#newPassword')!;
    const button = page.querySelector<HTMLButtonElement>('.update-password-btn')!;
    const type = async (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };

    await type('12345');
    expect(page.textContent).not.toContain('at least 6 characters');
    expect(button.disabled).toBe(true);

    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(page.textContent).toContain('Must be at least 6 characters.');

    await type('123456');
    expect(page.querySelector('.field-error')).toBeNull();
    expect(button.disabled).toBe(false);
  });

  it('should only allow updating with every field filled and matching new passwords', () => {
    const filled = { currentPassword: 'old', newPassword: '123456', confirmPassword: '123456' };
    component.changePasswordObj.set(filled);
    expect(component.canUpdatePassword()).toBe(true);

    for (const field of Object.keys(filled)) {
      component.changePasswordObj.set({ ...filled, [field]: '' });
      expect(component.canUpdatePassword(), `empty ${field}`).toBe(false);
    }

    component.changePasswordObj.set({ ...filled, confirmPassword: '1234567' });
    expect(component.passwordsDiffer()).toBe(true);
    expect(component.canUpdatePassword(), 'different passwords').toBe(false);
  });

  it('should show and hide each password on its own', async () => {
    component.userInfo.set({ name: 'Test User', email: '', phoneNumber: '', role: '' });
    component.toggleChangePasswordVisible.set(true);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const types = () => [...page.querySelectorAll<HTMLInputElement>('.password-field input')].map((el) => el.type);
    expect(types()).toEqual(['password', 'password', 'password']);

    page.querySelectorAll<HTMLButtonElement>('.toggle-password')[1].click();
    await fixture.whenStable();
    expect(types()).toEqual(['password', 'text', 'password']);
  });
});
