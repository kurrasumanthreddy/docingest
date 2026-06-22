import { AuthService } from './../service/auth';
import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { Adminfiles } from "../adminfiles/adminfiles";
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../service/toast';


Chart.register(...registerables);

interface FileDetail {
  name: string;
  type?: string;
  lastUpdated: string;
  status: 'Ingested' | 'Routed' | 'Extracted' | 'Classified' | 'Error';
}
interface User {
  name: string;
  email: string;
  lastLogin: string;
  files: FileDetail[];
}

@Component({
  selector: 'app-admindashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, Adminfiles, FormsModule],
  templateUrl: './admindashboard.html',
  styleUrls: ['./admindashboard.css']
})
export class Admindashboard {
  @ViewChild('barCanvas') barCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('lineCanvas') lineCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('doughnutCanvas') doughnutCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('statusPieCanvas') statusPieCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('typeBarCanvas') typeBarCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('userFileCanvas') userFileCanvas!: ElementRef<HTMLCanvasElement>;

  name :string|null = null;
  currentPage = 1;
  pageSize = 10;
  selectedUser: User | null = null;
  emailError: string = '';
passwordError: string = '';
formValid: boolean = false;

private emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


private passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+]).{8,}$/;

users: User[] = Array.from({ length: 20 }, (_, i) => {
  const totalFiles = Math.floor(Math.random() * 6) + 5; // 5–10 files
  const errorCount = Math.floor(Math.random() * 4); // max 0–5 errors
  const remaining = totalFiles - errorCount;

  // Distribute remaining files across stages
  const routed = Math.floor(remaining * 0.3);
  const classified = Math.floor(remaining * 0.3);
  const extracted = Math.floor(remaining * 0.2);
  const ingested = remaining - (routed + classified + extracted);

  const statusPool: ('Error' | 'Routed' | 'Classified' | 'Extracted' | 'Ingested')[] = [
    ...Array(errorCount).fill('Error'),
    ...Array(routed).fill('Routed'),
    ...Array(classified).fill('Classified'),
    ...Array(extracted).fill('Extracted'),
    ...Array(ingested).fill('Ingested')
  ];


  // Shuffle statusPool
  for (let j = statusPool.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [statusPool[j], statusPool[k]] = [statusPool[k], statusPool[j]];
  }

  return {
    name: `User ${i + 1}`,
    email: `user${i + 1}@example.com`,
    lastLogin: new Date(Date.now() - Math.random() * 30 * 86400000).toISOString().split('T')[0],
    files: statusPool.map((status, idx) => ({
      name: `file_${idx + 1}.pdf`,
      type: ['Invoice', 'Resume', 'Contract', 'Payslip'][Math.floor(Math.random() * 4)],
      lastUpdated: new Date(Date.now() - Math.random() * 10 * 86400000).toISOString().split('T')[0],
      status
    }))
  };
});



  constructor(public router: Router,  private http: HttpClient,private authService:AuthService,private toastService:ToastService) {}

  ngOnInit() {
    const token = localStorage.getItem('token');

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.name = payload?.email || 'User';

      } catch (err) {
        console.warn('Invalid token format', err);
      }
    }
    setTimeout(() => this.renderCharts(), 0);
  }

  get paginatedUsers(): User[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.users.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.users.length / this.pageSize);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) this.currentPage++;
  }

  prevPage() {
    if (this.currentPage > 1) this.currentPage--;
  }

  selectUser(user: User) {
    this.selectedUser = user;
  }

  closeDetails() {
    this.selectedUser = null;
  }


  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }


  showCreateUser = false;
  newUser = {
    email: '',
    role: 'user',
    password: ''
  };

  openCreateUserModal() {
    this.showCreateUser = true;
    this.generatePassword(); // auto-suggest when modal opens
  }

  closeCreateUserModal() {
    this.showCreateUser = false;
    this.newUser = { email: '', role: 'user', password: '' };
  }

  generatePassword() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+";
    this.newUser.password = Array.from({ length: 10 }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join('');
  }

  createUser() {
    const payload = {
      email: this.newUser.email,
      password: this.newUser.password,
      role: this.newUser.role

    };

    this.authService.createuser(this.newUser.email, this.newUser.password, this.newUser.role).subscribe({
      next: (response) => {
        console.log('User created successfully:', response);
        this.closeCreateUserModal();
         this.toastService.show({
        type: 'success',
         message: "User created successfully",

       });
        this.router.navigate(['/admin']);
      },
      error: (error) => {
        console.error('Error creating user:', error);
         this.toastService.show({
        type: 'error',
         message: error.Message || 'Error Creating User',

       });

      }
    });

  }


  renderCharts() {
    const allFiles = this.users.flatMap(u => u.files);
    const statusCount = { Ingested: 0, Routed: 0, Extracted: 0, Classified: 0, Error: 0 };
    const typeCount: Record<string, number> = {};

    allFiles.forEach(file => {
      statusCount[file.status] = (statusCount[file.status] || 0) + 1;
      if (file.type) typeCount[file.type] = (typeCount[file.type] || 0) + 1;
    });

    new Chart(this.barCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
          label: 'Files/day',
          data: [5, 10, 7, 12, 8, 9, 20],
          backgroundColor: '#4f46e5'
        }]
      },
      options: { responsive: true }
    });

    new Chart(this.lineCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr'],
        datasets: [{
          label: 'Users/month',
          data: [20, 35, 40, 50],
          borderColor: '#06b6d4',
          fill: false
        }]
      },
      options: { responsive: true }
    });

    new Chart(this.doughnutCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Success', 'Failed'],
        datasets: [{
          data: [60, 15],
          backgroundColor: ['#34d399', '#f87171']
        }]
      },
      options: { responsive: true }
    });

    new Chart(this.statusPieCanvas.nativeElement, {
      type: 'pie',
      data: {
        labels: Object.keys(statusCount),
        datasets: [{
          label: 'File Status',
          data: Object.values(statusCount),
          backgroundColor: ['#34d399', '#60a5fa', '#fbbf24', '#a78bfa', '#f87171']
        }]
      },
      options: { responsive: true }
    });

    new Chart(this.typeBarCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: Object.keys(typeCount),
        datasets: [{
          label: 'Document Types',
          data: Object.values(typeCount),
          backgroundColor: '#818cf8'
        }]
      },
      options: { responsive: true }
    });

    new Chart(this.userFileCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: this.users.map(u => u.name),
        datasets: [{
          label: 'Files per User',
          data: this.users.map(u => u.files.length),
          borderColor: '#10b981',
          fill: false
        }]
      },
      options: { responsive: true }
    });
  }





validateUserForm() {
  this.emailError = '';
  this.passwordError = '';
  this.formValid = true;

  if (!this.newUser.email.trim()) {
    this.emailError = 'Email is required';
    this.formValid = false;
  } else if (!this.emailRegex.test(this.newUser.email)) {
    this.emailError = 'Invalid email format';
    this.formValid = false;
  }

  if (!this.newUser.password) {
    this.passwordError = 'Password is required';
    this.formValid = false;
  } else if (!this.passwordRegex.test(this.newUser.password)) {
    this.passwordError = 'Password must be at least 8 chars, include uppercase, number & special char';
    this.formValid = false;
  }
}





}
