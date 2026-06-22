import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FlowStep } from '../service/upload';

@Component({
  selector: 'app-uploaddataflow',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './uploaddataflow.html',
  styleUrls: ['./uploaddataflow.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Uploaddataflow {
  @Input() flowSteps: FlowStep[] = [];
  selectedStepIndex: number | null = null;

  trackByIndex(index: number, item: any): number {
    return index;
  }

  selectStep(i: number): void {
    this.selectedStepIndex = i;
  }

  closeDetails(): void {
    this.selectedStepIndex = null;
  }
}
