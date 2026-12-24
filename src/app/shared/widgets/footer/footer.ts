import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {
  /** The app shell owns this state. Signed-out visitors are sent to sign in, as on the home page. */
  readonly loggedIn = input(false);

  protected readonly year = new Date().getFullYear();
}
