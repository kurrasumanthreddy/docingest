import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, timer, switchMap, takeWhile, map, catchError, of } from 'rxjs';
import { BASE_API_URL } from '../api.constant';
import { AuthService } from './auth';

export interface FlowStep {
  icon: string;
  label: string;
  status: 'pending' | 'in-progress' | 'done' | 'error';
  details: any;
}

export interface DocumentResponse {
  DocumentId: string;
  FileName: string;
  BlobUrl: string;
  UploadDate: string;
  Source: string;
  Status: string;
  Type: string;
  Confidence: number;
  IngestedAt?: string;
  ExtractedAt?: string;
  ExtractedText?: string;
  ClassifiedAt?: string;
  RoutedAt?: string;
  AgentTime?: number;
  OcrTimeSeconds?: number;
  LastUpdated?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UploadService {
  private baseUrl = `${BASE_API_URL}/documents`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  uploadFile(file: File): Observable<{ documentId: string, blobUrl: string }> {
    const formData = new FormData();
    formData.append('document', file);

    const userId = this.authService.getUserId();
    if (userId) {
      formData.append('userId', userId);
    }

    return this.http.post<{ documentId: string, blobUrl: string }>(`${this.baseUrl}/upload`, formData);
  }

  getDocumentStatus(documentId: string): Observable<DocumentResponse> {
    // Add timestamp to prevent cache issues
    return this.http.get<DocumentResponse>(`${this.baseUrl}/${documentId}?_ts=${Date.now()}`);
  }

  pollDocumentStatus(documentId: string, pollingInterval = 2000, maxAttempts = 30): Observable<FlowStep[]> {
    let attempts = 0;
    return timer(0, pollingInterval).pipe(
      switchMap(() =>
        this.getDocumentStatus(documentId).pipe(
          catchError(() => of(null))
        )
      ),
      map(doc => this.mapDocumentToFlowSteps(doc)),
      takeWhile(steps => {
        attempts++;
        const lastStep = steps[steps.length - 1];
        return !(lastStep.status === 'done' || attempts >= maxAttempts);
      }, true)
    );
  }

  private mapDocumentToFlowSteps(doc: DocumentResponse | null): FlowStep[] {
    if (!doc) return this.getDefaultFlowSteps('error');

    const stepsOrder = ['IngestedAt', 'ExtractedAt', 'ClassifiedAt', 'RoutedAt'] as const;
    const labels = ['Ingest Document', 'Extract Content', 'Classify Type', 'Route to Destination'];
    const icons = ['upload', 'filter_alt', 'category', 'sync_alt'];

    // Determine step statuses based on timestamps
    const stepStatuses: ('done' | 'pending')[] = stepsOrder.map(key =>
      doc[key] ? 'done' : 'pending'
    );

    const firstPendingIndex = stepStatuses.indexOf('pending');

    const finalStatuses: ('done' | 'in-progress' | 'pending' | 'error')[] = stepStatuses.map((_, i) => {
      if (firstPendingIndex === -1) return 'done';
      if (i < firstPendingIndex) return 'done';
      if (i === firstPendingIndex) return 'in-progress';
      return 'pending';
    });

    // Handle backend error status
    if (doc.Status && doc.Status.toLowerCase().includes('error')) {
      let errorStepIndex = -1;

      // Try to find specific step indicated by the status string
      for (let i = 0; i < stepsOrder.length; i++) {
        if (doc.Status.toLowerCase().includes(stepsOrder[i].toLowerCase())) {
          errorStepIndex = i;
          break;
        }
      }

      // If no specific step indicated, mark first in-progress step as error
      if (errorStepIndex === -1) {
        errorStepIndex = firstPendingIndex >= 0 ? firstPendingIndex : 0;
      }

      if (errorStepIndex >= 0 && errorStepIndex < finalStatuses.length) {
        finalStatuses[errorStepIndex] = 'error';
      }
    }

    return stepsOrder.map((key, i) => ({
      icon: icons[i],
      label: labels[i],
      status: finalStatuses[i],
      details: {
        time: doc[key] ? new Date(doc[key]!).toLocaleTimeString() : '—',
        ...(key === 'IngestedAt' && { fileName: doc.FileName, source: doc.Source }),
        ...(key === 'ExtractedAt' && { agentTime: doc.AgentTime, ocrTime: doc.OcrTimeSeconds }),
        ...(key === 'ClassifiedAt' && { type: doc.Type, confidence: doc.Confidence + '%' }),
        ...(key === 'RoutedAt' && { status: doc.Status }),
      }
    }));
  }

  getDefaultFlowSteps(status: 'pending' | 'error'): FlowStep[] {
    return [
      { icon: 'upload', label: 'Ingest Document', status, details: {} },
      { icon: 'filter_alt', label: 'Extract Content', status, details: {} },
      { icon: 'category', label: 'Classify Type', status, details: {} },
      { icon: 'sync_alt', label: 'Route to Destination', status, details: {} }
    ];
  }

  getDocumentsByUser(userId: string): Observable<DocumentResponse[]> {
    return this.http.get<DocumentResponse[]>(`${this.baseUrl}/user/${userId}`);
  }


  reextractDocument(documentId: string, blobUrl:string): Observable<any> {
    const payload ={ blobUrl};
    return this.http.post(`${this.baseUrl}/${documentId}/reextract`, payload);
  }

  reclassifyDocument(documentId: string, extractedText:string): Observable<any> {
    const payload ={ extractedText};
    return this.http.post(`${this.baseUrl}/${documentId}/reclassify`, payload);
  }

  routeToManual(documentId:string, type:string,blobUrl:string,fileName:string): Observable<any> {
    const payload = { type, blobUrl, fileName };
    return this.http.put(`${this.baseUrl}/${documentId}/ManualRoute`, payload);
  }
  getAllDocuments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/getAllDetails`);
  }


}
