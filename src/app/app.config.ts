import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
// Keycloak disabled for now: restore inject and provideAppInitializer above when re-enabling.
// import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { tokenInterceptor } from './core/interceptors/token-interceptor';
// import { KeycloakService } from './core/services/keycloak/keycloak-service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // New pages open at the top, also from a footer link; going back returns to the old position.
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withInterceptors([tokenInterceptor])),

    // Keycloak disabled for now.
    // provideAppInitializer(() => {
    //   const keycloakService = inject(KeycloakService);
    //
    //   return keycloakService.init();
    // }),
  ],
};
