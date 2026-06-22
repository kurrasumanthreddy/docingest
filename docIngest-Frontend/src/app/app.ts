import { Component } from '@angular/core';
import { RouterModule, RouterOutlet } from '@angular/router';
import { LandingPage } from "./landing-page/landing-page";
import { ToastComponent } from './toast/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterModule, ToastComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  template : `<router-outlet />`

})
export class App {
  protected title = 'DocumentIngestion';
}
