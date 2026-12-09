import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { VerifyEmail } from './pages/auth/verify-email/verify-email';
import { UserProfile } from './pages/auth/user-profile/user-profile';
import { authGuard, adminGuard, loginModalGuard, registerModalGuard } from './core/guards/auth-guard';
import { RecoverPassword } from './pages/auth/recover-password/recover-password';
import { VerifyOtp } from './pages/verify-otp/verify-otp';
import { CreateStation } from './pages/station/create-station/create-station';
import { StationList } from './pages/station/station-list/station-list';
import { EditStation } from './pages/station/edit-station/edit-station';
import { NotFound } from './pages/not-found/not-found';
import { Settings } from './pages/admin/settings/settings';
import { StationDistanceAndFare } from './pages/station-distance-and-fare/station-distance-and-fare';
import { PurchaseTicket } from './pages/journey/purchase-ticket/purchase-ticket';
import { PaymentOption } from './pages/payment/payment-option/payment-option';
import { PayFromBalance } from './pages/payment/pay-from-balance/pay-from-balance';
import { Dashboard } from './pages/dashboard/dashboard';
import { Ticket } from './pages/journey/ticket/ticket';
import { QrScanner } from './pages/journey/qr-scanner/qr-scanner';
import { ScannerConfiguration } from './pages/admin/scanner-configuration/scanner-configuration';
import { PaymentSuccessful } from './pages/payment/payment-successful/payment-successful';
import { RapidPass } from './pages/journey/rapid-pass/rapid-pass';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full'
    },
    {
        path: 'home',
        component: Home
    },
    {
        // Login is shown as a modal; opening /login opens it and returns to home.
        path: 'login',
        canActivate: [loginModalGuard],
        children: []
    },
    {
        // Register is also a modal, opened the same way as login.
        path: 'register',
        canActivate: [registerModalGuard],
        children: []
    },
    {
        path: 'verify-email',
        component: VerifyEmail
    },
    {
        path: 'user-profile',
        component: UserProfile,
        canActivate: [authGuard]
    },
    {
        path: 'recover-password',
        component: RecoverPassword,
    },
    {
        path: 'verify-otp',
        component: VerifyOtp,
    },
    {
        path: 'create-station',
        component: CreateStation,
        canActivate: [adminGuard],
    },
    {
        path: 'stations',
        component: StationList,
    },
    {
        path: 'stations/edit/:stationId',
        component: EditStation,
    },
    {
        path: 'settings',
        component: Settings,
    },
    {
        path: 'distance&fare',
        component: StationDistanceAndFare,
    },
    {
        path: 'ticket-purchase',
        component: PurchaseTicket,
    },
    {
        path: 'payment-option',
        component: PaymentOption,
    },
    {
        path: 'account-balance-payment',
        component: PayFromBalance,
    },
    {
        path: 'payment-result',
        component: PaymentSuccessful,
    },
    {
        path: 'dashboard',
        component: Dashboard,
    },
    {
        path: 'tickets',
        component: Ticket,
    },
    {
        path: 'rapid-pass',
        component: RapidPass,
    },
    {
        path: 'journeys',
        loadComponent: () =>
            import('./pages/journey/journey-history/journey-history').then((m) => m.JourneyHistory),
        canActivate: [authGuard],
    },
    {
        path: 'journeys/:id',
        loadComponent: () =>
            import('./pages/journey/journey-detail/journey-detail').then((m) => m.JourneyDetail),
        canActivate: [authGuard],
    },
    {
        path: 'select-scanner',
        component: ScannerConfiguration,
    },
    {
        path: 'qr-scanner',
        component: QrScanner,
    },
    {
        path: 'not-found',
        component: NotFound,
    },
    {
        path: '**',
        redirectTo: 'not-found',
    }
];
