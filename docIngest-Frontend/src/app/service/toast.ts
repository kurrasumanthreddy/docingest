import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface ToastMessage {
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private messagesSubject = new BehaviorSubject<ToastMessage[]>([]);
  messages$ = this.messagesSubject.asObservable();

  show(message: ToastMessage) {
    const current = this.messagesSubject.value;

    // ✅ Clone the object to ensure unique reference and force change detection
    const newMessage = { ...message, messageId: Date.now()+Math.random() };

    this.messagesSubject.next([...current, newMessage]);

    // ✅ Use newMessage in timeout to remove the exact reference
    setTimeout(() => {
      this.remove(newMessage);
    }, message.duration || 3000);
  }

  remove(message: ToastMessage) {
    const updated = this.messagesSubject.value.filter((m) => m !== message);
    this.messagesSubject.next(updated);
  }
}
