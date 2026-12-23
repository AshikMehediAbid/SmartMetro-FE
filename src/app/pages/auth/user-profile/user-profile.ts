import { Component, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../../core/services/auth/auth-service';
import { KeycloakService } from '../../../core/services/keycloak/keycloak-service';
import { ToastService } from '../../../core/services/toast/toast-service';
import { FormsModule } from '@angular/forms';
import { passwordError } from '../../../shared/validators/password';

const ALL_HIDDEN = { current: false, new: false, confirm: false };

@Component({
  selector: 'app-user-profile',
  imports: [FormsModule],
  templateUrl: './user-profile.html',
  styleUrl: './user-profile.css',
})
export class UserProfile implements OnInit {
  private _authService = inject(AuthService);
  private keycloakService = inject(KeycloakService);
  private toastService = inject(ToastService);

  readonly passwordError = passwordError;

  userInfo = signal<UserProfileModel | null>(null);
  isKeycloakUser = signal(false);
  toggleChangePasswordVisible = signal<boolean>(false);
  changePasswordObj = signal<ChangePasswordModel>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  shownPasswords = signal(ALL_HIDDEN);

  ngOnInit() {
    this.isKeycloakUser.set(this._authService.getAuthProvider() === 'keycloak');
    this.getUserProfile();
  }

  getUserProfile() {
    this.userInfo.set(this._authService.getDisplayProfile());
  }

  onEditProfileClick() {
    if (this.isKeycloakUser()) {
      this.keycloakService.editProfile();
      return;
    }

    this.toastService.info('Edit profile is not available yet.');
  }

  onChangePasswordClick() {
    if (this.isKeycloakUser()) {
      this.keycloakService.changePassword();
      return;
    }

    this.shownPasswords.set(ALL_HIDDEN);
    this.toggleChangePasswordVisible.set(!this.toggleChangePasswordVisible());
  }

  togglePassword(field: keyof typeof ALL_HIDDEN) {
    this.shownPasswords.update((shown) => ({ ...shown, [field]: !shown[field] }));
  }

  /** True once the user has started to repeat the new password and it is not the same. */
  passwordsDiffer(): boolean {
    const form = this.changePasswordObj();
    return !!form.confirmPassword && form.newPassword !== form.confirmPassword;
  }

  /** True once every field is filled in, the new password is long enough and it is repeated correctly. */
  canUpdatePassword(): boolean {
    const form = this.changePasswordObj();
    return (
      Object.values(form).every((value) => value.trim()) &&
      !passwordError(form.newPassword, true) &&
      !this.passwordsDiffer()
    );
  }

  onUpdatePasswordClick() {
    this._authService.changePassword(this.changePasswordObj()).subscribe({
      next: (response) => {
        this.toastService.success(response.message);
        this.toggleChangePasswordVisible.set(false);
        this.shownPasswords.set(ALL_HIDDEN);
        this.changePasswordObj.set({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      },
      error: (error) => {
        this.toastService.error(error.error?.message ?? 'Change password failed. Please try again.');
      },
    });
  }
}

export interface UserProfileModel {
  name: string;
  email: string;
  phoneNumber: string;
  role: string;
}

export interface ChangePasswordModel {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
