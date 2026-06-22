import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Adminfiles } from './adminfiles';

describe('Adminfiles', () => {
  let component: Adminfiles;
  let fixture: ComponentFixture<Adminfiles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Adminfiles]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Adminfiles);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
