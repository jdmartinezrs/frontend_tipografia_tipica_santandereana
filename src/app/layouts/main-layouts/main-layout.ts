import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MainSidebar } from '../main-layouts/main-sidebar/main-sidebar';
import { MainHeader } from './main-header/main-header';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, MainSidebar, MainHeader],
  templateUrl: './main-layout.html',
})
export class MainLayout {}
