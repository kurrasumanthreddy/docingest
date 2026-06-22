import { Component ,ChangeDetectorRef} from '@angular/core';
import { ToastService,ToastMessage } from '../service/toast';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.html',
  styleUrls: ['./toast.css'],
  imports:[CommonModule,FormsModule]
})
export class ToastComponent {
  messages: ToastMessage[] = [];

  constructor(public toastService: ToastService,private cdr: ChangeDetectorRef) {
    this.toastService.messages$.subscribe((msgs) => {
      this.messages = msgs;
      this.cdr.detectChanges();
    });
  }

  closeToast(msg: ToastMessage) {
    this.toastService.remove(msg);
  }
}
