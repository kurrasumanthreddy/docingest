import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {BASE_API_URL} from '../api.constant';
import { ToastService } from './toast';

interface LoginResponse {
  token: string;
  userId: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${BASE_API_URL}/auth/login`;

  constructor(private http: HttpClient,private toastService:ToastService) {}

  login(email: string, password: string): Observable<LoginResponse> {
    const payload = { email, password };

    return this.http.post<LoginResponse>(this.apiUrl, payload).pipe(
      tap((res: LoginResponse) => {
        this.setSession(res.token, res.userId, res.role);
      })
    );
  }
  register(email:string, password:string):Observable<any>{
    const payload= { email, password };
    return this.http.post(`${BASE_API_URL}/auth/register`, payload);
  }
  createuser(email:string, password:string,role:string):Observable<any>{
    const payload= { email, password,role };
    return this.http.post(`${BASE_API_URL}/auth/register`, payload);
  }


  private setSession(token: string, userId: string, role: string): void {
    localStorage.setItem('token', token);
    localStorage.setItem('userId', userId);
    localStorage.setItem('role', role);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getUserId(): string | null {
    return localStorage.getItem('userId');
  }

  getUserRole(): string | null {
    return localStorage.getItem('role');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');
     this.toastService.show({
        type: 'info',
         message: 'See you soon! You’ve been logged out. 😊',

       });
  }

}
