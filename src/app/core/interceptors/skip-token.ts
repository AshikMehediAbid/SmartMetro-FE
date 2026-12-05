import { HttpContextToken } from '@angular/common/http';

/** Set on a request that must be sent anonymously, even if a user is logged in. */
export const SKIP_TOKEN = new HttpContextToken<boolean>(() => false);
