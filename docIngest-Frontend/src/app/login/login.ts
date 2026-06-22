import { AuthService } from './../service/auth';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ToastService } from '../service/toast';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatIconModule,
    MatButtonModule,
    RouterModule
  ]
})
export class Login {
  form!: FormGroup;
  hidePassword = true;
  role:string = 'user';

  constructor(private fb: FormBuilder,private authService: AuthService, private router: Router,private toastService:ToastService) {
    this.initForm();
  }

  initForm() {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  togglePassword() {
    this.hidePassword = !this.hidePassword;
  }

  isInvalid(field: string): boolean {
    const control = this.form.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit() {
    if (this.form.invalid) return;
    const { email, password } = this.form.value;
    this.authService.login(email,password).subscribe({
      next:()=>{
        console.log('Login Sucessfull');
        this.toastService.show({
        type: 'info',
         message: '😎 You are in! Lets get things done.',

       });
        this.role = this.authService.getUserRole()?? 'user';
        if(this.role === 'admin') {
          this.router.navigate(['/admin']);
          return;
        }
        this.router.navigate(['']);

      },
      error: (err) => {
        this.toastService.show({
        type: 'error',
         message: err.message || 'Invalid Credentials',

       });
      console.error('Login failed:', err.error.message);
    }
    });

  }
}

