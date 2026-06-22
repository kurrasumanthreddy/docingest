import {
  Component, Input, Output, EventEmitter, OnInit, OnDestroy, ChangeDetectorRef
} from '@angular/core';
import { HttpClient, HttpParams, HttpEventType } from '@angular/common/http';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-gmail-documents',
  templateUrl: './gmail-documents.html',
  styleUrls: ['./gmail-documents.css'],
  imports: [CommonModule]
})
export class GmailDocumentsComponent implements OnInit, OnDestroy {
  @Input() userId!: string;
  @Output() close = new EventEmitter<void>();

  attachments: any[] = [];
  loading = false;
  needsAuth = false;
  authUrl: string | null = null;
  errorMessage: string | null = null;

  uploadStatuses: { [fileName: string]: string } = {};
  uploadCompleted = false;

  private pollIntervalId: any = null;
  private pollCount = 0;
  private maxPolls = 20; // ~10 seconds polling

  constructor(private http: HttpClient, private cdref: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.startFetchFlow();
  }

  ngOnDestroy(): void {
    this.clearPolling();
  }

  private startFetchFlow(): void {
    this.loading = true;
    this.errorMessage = null;
    this.attachments = [];
    this.uploadStatuses = {};
    this.needsAuth = false;
    this.authUrl = null;
    this.uploadCompleted = false;

    this.tryFetchAttachments();
  }

  private tryFetchAttachments(): void {
    const params = new HttpParams().set('userId', this.userId);

    this.http.get<any>('http://localhost:5000/api/email/fetch', { params }).subscribe({
      next: res => {
        if (res.needsAuth && res.authUrl) {
          if (!this.authUrl) {
            this.authUrl = res.authUrl;
            if (this.authUrl) window.open(this.authUrl, '_blank');
          }
          this.needsAuth = true;
          this.loading = false;
          this.errorMessage = 'Please complete Gmail authorization in the new tab...';
          this.startPolling();
        } else if (res.attachments?.length) {
          this.clearPolling();
          this.needsAuth = false;
          this.authUrl = null;
          this.attachments = res.attachments;
          this.errorMessage = null;
          this.loading = false;
        } else {
          this.clearPolling();
          this.attachments = [];
          this.errorMessage = res.message || 'No attachments found.';
          this.loading = false;
        }
        this.cdref.detectChanges();
      },
      error: err => {
        this.clearPolling();
        this.errorMessage = 'Failed to fetch Gmail attachments.';
        this.loading = false;
        this.cdref.detectChanges();
      }
    });
  }

  private startPolling(): void {
    if (this.pollIntervalId) return;

    this.pollCount = 0;
    this.pollIntervalId = setInterval(() => {
      this.pollCount++;
      this.tryFetchAttachments();

      if (this.pollCount >= this.maxPolls) {
        this.clearPolling();
        if (this.needsAuth) {
          this.errorMessage = 'Authorization not completed. Please try again.';
        }
      }
    }, 500);
  }

  private clearPolling(): void {
    if (this.pollIntervalId) {
      clearInterval(this.pollIntervalId);
      this.pollIntervalId = null;
    }
  }

  async uploadAll(): Promise<void> {
    if (!this.attachments.length) return;

    this.uploadStatuses = {};
    this.uploadCompleted = false;
    this.attachments.forEach(att => {
      this.uploadStatuses[att.fileName] = 'Pending';
    });

    const uploadNext = async (index: number): Promise<void> => {
      if (index >= this.attachments.length) {
        this.uploadCompleted = true;
        return;
      }

      const att = this.attachments[index];
      this.uploadStatuses[att.fileName] = 'Uploading... 0%';
      this.cdref.detectChanges();

      const blob = this.base64ToBlob(att.bufferBase64, att.mimeType);

      const formData = new FormData();
      formData.append('userId', this.userId);
      formData.append('document', blob, att.fileName);

      // Uncomment this to do actual upload:
      /*
      this.http.post<any>('http://localhost:5000/api/documents/emailupload', formData, {
        reportProgress: true,
        observe: 'events'
      }).subscribe({
        next: event => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            const percent = Math.round((event.loaded / event.total) * 100);
            this.uploadStatuses[att.fileName] = `Uploading... ${percent}%`;
            this.cdref.detectChanges();
          } else if (event.type === HttpEventType.Response) {
            this.uploadStatuses[att.fileName] = 'Uploaded';
            this.cdref.detectChanges();
            uploadNext(index + 1);
          }
        },
        error: () => {
          this.uploadStatuses[att.fileName] = 'Upload Failed';
          this.cdref.detectChanges();
          uploadNext(index + 1);
        }
      });
      */

      // Simulated upload instead of actual API call:
      await this.simulateUpload(att.fileName);

      // Continue with next file
      await uploadNext(index + 1);
    };

    await uploadNext(0);
  }

  private simulateUpload(fileName: string): Promise<void> {
    return new Promise(resolve => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 20) + 10;
        if (progress >= 100) {
          this.uploadStatuses[fileName] = 'Uploaded';
          this.cdref.detectChanges();
          clearInterval(interval);
          resolve();
        } else {
          this.uploadStatuses[fileName] = `Uploading... ${progress}%`;
          this.cdref.detectChanges();
        }
      }, 300);
    });
  }

  base64ToBlob(base64: string, mime: string): Blob {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length).fill(0).map((_, i) => byteCharacters.charCodeAt(i));
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mime });
  }

  closeModal(): void {
    this.clearPolling();
    this.close.emit();
  }
}
