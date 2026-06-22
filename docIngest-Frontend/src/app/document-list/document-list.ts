import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { UploadService, DocumentResponse } from '../service/upload';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../service/auth';
import { NavbarComponent } from '../navbar/navbar';
import { ToastService } from '../service/toast';

@Component({
  selector: 'app-document-list',
  standalone: true,
  templateUrl: './document-list.html',
  styleUrls: ['./document-list.css'],
  imports: [FormsModule, CommonModule, NavbarComponent]
})
export class DocumentListComponent implements OnInit {
  documents: DocumentResponse[] = [];
  paginatedDocs: DocumentResponse[] = [];
  pageSize = 10;
  currentPage = 1;

  routeOptions = ['Invoice', 'Resume', 'Contract', 'Application Form', 'PaySlip', 'Medical Report', 'GovernmentID'];

  // Map to track which documents have route dropdown disabled after routing
  routingDisabledMap = new Map<string, boolean>();

  constructor(
    private documentService: UploadService,
    private authService: AuthService,
    private cdRef: ChangeDetectorRef,
    private toastService:ToastService
  ) {}

  ngOnInit(): void {
    const userId = this.authService.getUserId();
    console.log('User ID:', userId);
    if (userId) {
      this.loadDocuments(userId);
    }
  }

  loadDocuments(userId: string): void {
    this.documentService.getDocumentsByUser(userId).subscribe(data => {
      console.log('Documents fetched:', data);
      this.documents = data;
      this.setPage(1);

      // Reset routingDisabledMap based on current statuses
      this.routingDisabledMap.clear();
      for (const doc of data) {
        if (doc.Status === 'Routed') {
          this.routingDisabledMap.set(doc.DocumentId, true);
        }
      }

      this.cdRef.detectChanges();
    });
  }

  setPage(page: number): void {
    this.currentPage = page;
    const start = (page - 1) * this.pageSize;
    this.paginatedDocs = this.documents.slice(start, start + this.pageSize);
  }

  totalPages(): number {
    return Math.ceil(this.documents.length / this.pageSize);
  }

  isActionDisabled(status: string): boolean {
    return status.toLowerCase() === 'error' || status === 'ManualReview';
  }

  isRouteEnabled(status: string): boolean {
    return status.toLowerCase() === 'error';
  }

  // New method to check if route select should be disabled
  isRouteDisabled(doc: DocumentResponse): boolean {
    // Disable if routingDisabledMap has this doc OR status is not 'error'
    return this.routingDisabledMap.get(doc.DocumentId) === true || !this.isRouteEnabled(doc.Status);
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'Ingested': return 'status-ingested';
      case 'Extracted': return 'status-extracted';
      case 'Classified': return 'status-classified';
      case 'Routed': return 'status-routed';
      case 'Error': return 'status-error';
      case 'ManualReview': return 'status-review';
      default: return '';
    }
  }

  onRouteSelect(doc: DocumentResponse, event: any): void {
    const selectedRoute = event.target.value;
    if (!selectedRoute) return;
    this.routingDisabledMap.set(doc.DocumentId, true);
    this.documentService.routeToManual(doc.DocumentId, selectedRoute, doc.BlobUrl, doc.FileName).subscribe({
      next: () => {
        this.routingDisabledMap.set(doc.DocumentId, true);
        console.log(`Routing initiated for "${doc.FileName}" to ${selectedRoute}`);
        doc.Status = 'Routed';
        this.setPage(this.currentPage);
        this.loadDocuments(this.authService.getUserId()!);
        this.cdRef.detectChanges();
        this.toastService.show({
        type: 'success',
         message: `Routing initiated for "${doc.FileName}" to ${selectedRoute}`,

       });
      },
      error: (error) => {
        console.error(`Error routing "${doc.FileName}" to ${selectedRoute}:`, error);
        this.toastService.show({
        type: 'error',
         message: error || `Error routing "${doc.FileName}" to ${selectedRoute}`,

       });

      }
    });
  }

  reclassify(doc: DocumentResponse): void {
    this.documentService.reclassifyDocument(doc.DocumentId, doc.ExtractedText ?? '').subscribe({
      next: () => {
        console.log(`Re-classify initiated for "${doc.FileName}"`);
        doc.Status = 'Classified';
         this.loadDocuments(this.authService.getUserId()!);
        this.cdRef.detectChanges();
        this.toastService.show({
        type: 'success',
         message: `Re-classify initiated for "${doc.FileName}"`,

       });
      },
      error: (error) => {
        console.error(`Error initiating re-classify for "${doc.FileName}":`, error);
        this.toastService.show({
        type: 'error',
         message: error || `Error initiating re-classify for "${doc.FileName}"`,

       });
      }
    });
  }

  reextract(doc: DocumentResponse): void {
    this.documentService.reextractDocument(doc.DocumentId, doc.BlobUrl).subscribe({
      next: () => {
        console.log(`Re-extraction initiated for "${doc.FileName}"`);
        doc.Status = 'Extracted';
        this.loadDocuments(this.authService.getUserId()!);
        this.cdRef.detectChanges();
        this.toastService.show({
        type: 'success',
         message: `Re-extraction initiated for "${doc.FileName}"`,

       });

      },
      error: (error) => {
        console.error(`Error initiating re-extraction for "${doc.FileName}":`, error);
        this.toastService.show({
        type: 'error',
         message: error || `Error initiating Re-extraction for "${doc.FileName}"`,

       });
      }
    });
  }
}
