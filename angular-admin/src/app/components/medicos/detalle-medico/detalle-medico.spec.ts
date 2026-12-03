import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { DetalleMedico } from './detalle-medico';

describe('DetalleMedico', () => {
  let component: DetalleMedico;
  let fixture: ComponentFixture<DetalleMedico>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleMedico],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(DetalleMedico);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.verify();
  });

  afterEach(() => fixture.destroy());

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});