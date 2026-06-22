import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GmailDocuments } from './gmail-documents';

describe('GmailDocuments', () => {
  let component: GmailDocuments;
  let fixture: ComponentFixture<GmailDocuments>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GmailDocuments]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GmailDocuments);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
