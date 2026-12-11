import { Component } from '@angular/core';

// The route guard always redirects; this empty component makes the guarded root route valid.
@Component({
  standalone: true,
  selector: 'app-route-redirect-page',
  template: '',
})
export class RouteRedirectPage {}
