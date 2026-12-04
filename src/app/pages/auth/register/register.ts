import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth/auth-service';
import { OtpVerificationType } from '../../../core/enums/OtpVerificationType';
import { RegisterModalService } from '../../../core/services/register-modal/register-modal-service';
import { ToastService } from '../../../core/services/toast/toast-service';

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

  registerObj = signal<RegisterModel>(emptyRegisterModel());

  onClose() {
    this.registerObj.set(emptyRegisterModel());
    this.registerModal.close();
  }

  onLoginClick() {
    this.onClose();
    this.router.navigate(['/login']);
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
