import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { FormularioMedico} from './formulario-medico';

describe('FormularioMedico', () => {
  let component: FormularioMedico;
  let fixture: ComponentFixture<FormularioMedico>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormularioMedico],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(FormularioMedico);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('http://localhost:3000/medicos').flush([]);
    fixture.detectChanges();
    http.verify();
  });

  afterEach(() => fixture.destroy());

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});