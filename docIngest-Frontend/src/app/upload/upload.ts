import { AuthService } from './../service/auth';
import { CommonModule } from '@angular/common';
import { Component, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { UploadService, FlowStep } from '../service/upload';
import { Uploaddataflow } from '../uploaddataflow/uploaddataflow';
import { Subscription } from 'rxjs';
import { ChangeDetectorRef } from '@angular/core';
import { NavbarComponent } from '../navbar/navbar';
import { ToastService } from '../service/toast';
import { GmailDocumentsComponent } from '../gmail-documents/gmail-documents';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, Uploaddataflow, NavbarComponent, GmailDocumentsComponent],
  templateUrl: './upload.html',
  styleUrls: ['./upload.css']
})
export class UploadComponent implements OnDestroy {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  uploadedFiles: File[] = [];
  uploadedDocumentId: string | null = null;
  uploading = false;
  errorMessage = '';
  downloadUrl: string | null = null;
  uploadedFileName: string | null = null;
  flowSteps: FlowStep[] = [];
  pollingSubscription: Subscription | null = null;
  private lastKnownStepStates: { [stepName: string]: string } = {};

  constructor(
    private router: Router,
    private uploadService: UploadService,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private authService: AuthService
  ) {}

  navigateToLanding(): void {
    this.router.navigate(['/']);
  }

  navigateToList(): void {
    this.router.navigate(['/userlist']);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files) this.handleFiles(files);
  }

  onFileChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.files) this.handleFiles(target.files);
  }

  handleFiles(files: FileList): void {
    this.uploadedFiles = Array.from(files);
    this.uploadedDocumentId = null;
    this.errorMessage = '';
    this.uploading = true;
    this.flowSteps = [...this.uploadService.getDefaultFlowSteps('pending')];

    if (this.uploadedFiles.length > 0) {
      const file = this.uploadedFiles[0];
      this.uploadedFileName = file.name;

      this.uploadService.uploadFile(file).subscribe({
        next: (res) => {
          this.downloadUrl = res.blobUrl;
          this.toastService.show({
            type: 'success',
            message: 'File Upload Successful',
          });
          this.uploadedDocumentId = res.documentId;
          this.startPollingStatus(res.documentId);
        },
        error: () => {
          this.errorMessage = 'File upload failed!';
          this.toastService.show({
            type: 'error',
            message: this.errorMessage,
          });
          this.flowSteps = [...this.uploadService.getDefaultFlowSteps('error')];
        },
        complete: () => {
          this.uploading = false;
        }
      });
    }
  }

  startPollingStatus(documentId: string): void {
    this.pollingSubscription?.unsubscribe();

    this.pollingSubscription = this.uploadService.pollDocumentStatus(documentId).subscribe({
      next: (steps) => {
        this.flowSteps = steps.map(step => {
          const previousStatus = this.lastKnownStepStates[step.label];
          const currentStatus = step.status;

          if (previousStatus && previousStatus !== currentStatus) {
            this.toastService.show({
              type: 'info',
              message: `Step "${step.label}" changed from "${previousStatus}" to "${currentStatus}"`,
            });
          }

          this.lastKnownStepStates[step.label] = currentStatus;
          return { ...step };
        });

        this.cdr.markForCheck();
      },
      error: () => {
        this.flowSteps = [...this.uploadService.getDefaultFlowSteps('error')];
        this.toastService.show({
          type: 'error',
          message: 'An error occurred while polling document status',
        });
        this.cdr.markForCheck();
      }
    });
  }

  showEmailModal = false;

  get userId(): string | null {
    return this.authService.getUserId();
  }

  openEmailConnector(): void {
    this.showEmailModal = true;
  }

  closeEmailConnector(): void {
    this.showEmailModal = false;
  }

  ngOnDestroy(): void {
    this.pollingSubscription?.unsubscribe();
  }
}
