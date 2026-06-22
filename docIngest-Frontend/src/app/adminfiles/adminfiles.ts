import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UploadService } from '../service/upload';
import { ToastService } from '../service/toast';

@Component({
  selector: 'app-adminfiles',
  standalone:true,
  imports:[CommonModule, FormsModule],
  templateUrl: './adminfiles.html',
  styleUrls: ['./adminfiles.css']
})
export class Adminfiles implements OnInit {
  documents: any[] = [];
  filteredDocs: any[] = [];

  // Filters
  sourceFilter: string = '';
  typeFilter: string = '';
  statusFilter: string = '';

  // Pagination
  pageSize = 8;
  currentPage = 1;

  // Sorting
  sortAsc: boolean = true;

  sources = ['API', 'Email'];
  types = ['Invoice', 'Contract', 'Resume', 'PaySlip', 'Medical Report', 'Application Form', 'GovernmentID', 'Other'];
  statuses = ['Ingested', 'Extracted', 'Classified', 'Routed', 'ManualRouting', 'error'];

  constructor(private http: HttpClient, private cdRef:ChangeDetectorRef,private uploadservie:UploadService,private toastService:ToastService) {}

  ngOnInit(): void {
    this.cdRef.detectChanges();
    this.uploadservie.getAllDocuments().subscribe({
      next: data => {
        console.log('Documents fetched:', data);
        this.documents = data;
        this.applyFilters();
        this.cdRef.detectChanges();
      },
      error: err =>{
      console.error('Error fetching documents:', err)
       this.toastService.show({
        type: 'error',
         message: err?.error?.message || 'Error Fetching Documents',

       });
      }

    });
  }

  applyFilters(): void {
    this.filteredDocs = this.documents.filter(doc => {
      return (!this.sourceFilter || doc.Source === this.sourceFilter) &&
             (!this.typeFilter || doc.Type === this.typeFilter) &&
             (!this.statusFilter || doc.Status === this.statusFilter);
    });
    this.sortByConfidence(); // Keep sorted
  }

  sortByConfidence(): void {
    this.filteredDocs.sort((a, b) => {
      return this.sortAsc ? a.Confidence - b.Confidence : b.Confidence - a.Confidence;
    });
  }

  toggleSort(): void {
    this.sortAsc = !this.sortAsc;
    this.sortByConfidence();
  }

  paginatedDocs(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredDocs.slice(start, start + this.pageSize);
  }

  totalPages(): number {
    return Math.ceil(this.filteredDocs.length / this.pageSize);
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages()) this.currentPage++;
  }

  prevPage(): void {
    if (this.currentPage > 1) this.currentPage--;
  }
}
