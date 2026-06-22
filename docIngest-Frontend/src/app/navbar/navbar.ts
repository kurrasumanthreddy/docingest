import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.css'],
  imports:[CommonModule]
})
export class NavbarComponent {
  userName: string | null = null;
  dropdownOpen = false;

  constructor(private router: Router,private authService: AuthService) {}
   ngOnInit(): void {
    const token = localStorage.getItem('token');

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.userName = payload?.email || 'User';

      } catch (err) {
        console.warn('Invalid token format', err);
      }
    }
  }

  navigateToLanding() {
    this.router.navigate(['/']);
  }

  navigateToList() {
    this.router.navigate(['/userlist']);
  }

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  logout(event: MouseEvent) {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
  navigateLogin(){
    this.router.navigate(['/login']);
  }
}
