import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuthService, Usuario } from '../../../features/auth/services/auth.service';
import { MainSidebar } from './main-sidebar';

describe('MainSidebar', () => {
  const currentUser = signal<Usuario | null>(null);
  let fixture: ComponentFixture<MainSidebar>;

  beforeEach(async () => {
    currentUser.set(null);
    await TestBed.configureTestingModule({
      imports: [MainSidebar],
      providers: [provideRouter([]), { provide: AuthService, useValue: { currentUser } }],
    }).compileComponents();
    fixture = TestBed.createComponent(MainSidebar);
  });

  it('shows the client links and the settings button at the bottom', () => {
    currentUser.set({ ...currentUser()!, usuarioId: 2, nombre: 'Cliente', username: 'cliente', email: 'c@example.com', rol: 'CLIENTE' });
    fixture.detectChanges();
    expect(Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map((a) => a.getAttribute('href')))
      .toEqual(['/fuentes', '/mis-fuentes', '/settings']);
  });

  it('shows three admin links under /admin', () => {
    currentUser.set({ ...currentUser()!, usuarioId: 1, nombre: 'Admin', username: 'admin', email: 'a@example.com', rol: 'ADMIN' });
    fixture.detectChanges();
    expect(Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map((a) => a.getAttribute('href')))
      .toEqual(['/admin/dashboard', '/admin/fuentes', '/admin/artistas', '/admin/cupones']);
  });

  it('shows no links until the user role is loaded', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('a').length).toBe(0);
  });
});
