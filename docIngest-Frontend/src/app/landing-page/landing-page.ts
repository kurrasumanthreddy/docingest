import { CommonModule } from '@angular/common';
import { Component,OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth';
import { NavbarComponent } from '../navbar/navbar';
import { ToastService } from '../service/toast';

@Component({
  selector: 'app-landing-page',
  standalone:true,
  imports: [CommonModule, NavbarComponent],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.css',
})
export class LandingPage implements OnInit {
   isLoggedIn = false;
  userName: string | null = null;
  dropdownOpen = false;

  constructor(private router: Router,private authService:AuthService,private toastService:ToastService) {}

  ngOnInit(): void {
    const token = localStorage.getItem('token');

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.userName = payload?.name || 'User';
        this.isLoggedIn = true;
      } catch (err) {
        console.warn('Invalid token format', err);
        this.isLoggedIn = false;
      }
    }
  }

  handlePrimaryAction(): void {
    this.isLoggedIn= this.authService.isLoggedIn();
    if (this.isLoggedIn) {
      this.router.navigate(['/upload']);
    } else {
      this.router.navigate(['/login']);
    }
  }
  toggleDropdown(): void {
    this.dropdownOpen = !this.dropdownOpen;
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

}
