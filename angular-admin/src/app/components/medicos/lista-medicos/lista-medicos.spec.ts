import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ListaMedicos } from './lista-medicos';

describe('ListaMedicos', () => {
  let component: ListaMedicos;
  let fixture: ComponentFixture<ListaMedicos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaMedicos],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaMedicos);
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
