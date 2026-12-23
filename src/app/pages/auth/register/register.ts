import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth-service';
import { OtpVerificationType } from '../../../core/enums/OtpVerificationType';
import { RegisterModalService } from '../../../core/services/register-modal/register-modal-service';
import { ToastService } from '../../../core/services/toast/toast-service';
import { passwordError } from '../../../shared/validators/password';
import { PHONE_NUMBER_PATTERN, phoneNumberError } from '../../../shared/validators/phone-number';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-register',
  imports: [FormsModule],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  authService = inject(AuthService);
  router = inject(Router);
  registerModal = inject(RegisterModalService);
  private toastService = inject(ToastService);

  readonly phonePattern = PHONE_NUMBER_PATTERN;
  readonly phoneNumberError = phoneNumberError;
  readonly passwordError = passwordError;

  registerObj = signal<RegisterModel>(emptyRegisterModel());
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  togglePassword() {
    this.showPassword.update((shown) => !shown);
  }

  toggleConfirmPassword() {
    this.showConfirmPassword.update((shown) => !shown);
  }

  onClose() {
    this.registerObj.set(emptyRegisterModel());
    this.showPassword.set(false);
    this.showConfirmPassword.set(false);
    this.registerModal.close();
  }

  onLoginClick() {
    this.onClose();
    this.router.navigate(['/login']);
  }

  /** The message to show under the email, or null for none. Waits until the user has left the field. */
  emailError(leftField: boolean): string | null {
    const email = this.registerObj().email;
    return leftField && email && !EMAIL_PATTERN.test(email) ? 'Enter a valid email address.' : null;
  }

  /** True once every field is filled in and valid, and the passwords match. */
  canRegister(): boolean {
    const form = this.registerObj();
    return (
      Object.values(form).every((value) => value.trim()) &&
      !this.emailError(true) &&
      !phoneNumberError(form.phoneNumber, true) &&
      !passwordError(form.password, true) &&
      form.password === form.confirmPassword
    );
  }

  onRegisterClick() {
    this.authService.userRegister(this.registerObj()).subscribe({
      next: (response) => {
        this.onClose();
        this.router.navigate(['/login']);
      },
      error: (error) => {
        // Keep the modal open with the entered values so the user can correct them.
        this.toastService.error(error.error?.message ?? 'Registration failed. Please try again.');
      },
    });
  }
}

function emptyRegisterModel(): RegisterModel {
  return {
    name: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
  };
}

export interface RegisterModel {
  name: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
}
