import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';

describe('app routes', () => {
  it('has a valid Angular route configuration', () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    expect(TestBed.inject(Router).config).toHaveLength(routes.length);
  });
});
