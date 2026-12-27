import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { iniciales } from '../core/util';
import { IconComponent } from './icon.component';

interface Item { ruta: string; texto: string; icono: string; }

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <div class="shell">
      <header class="topbar">
        <button class="btn btn-quiet btn-sm" (click)="abierto.set(true)" aria-label="Abrir menú"><app-icon name="menu" [size]="22" /></button>
        <span class="brand-mini"><span class="logo">QR</span> Asistencia</span>
      </header>

      @if (abierto()) { <div class="scrim" (click)="abierto.set(false)"></div> }
      <aside class="side" [class.open]="abierto()">
        <div class="brand">
          <span class="logo">QR</span>
          <div><strong>Asistencia</strong><small>UNAMBA · Informática</small></div>
        </div>
        <nav>
          @for (i of items(); track i.ruta) {
            <a [routerLink]="i.ruta" routerLinkActive="active" (click)="abierto.set(false)"><app-icon [name]="i.icono" /> {{ i.texto }}</a>
          }
        </nav>
        <div class="user">
          <span class="avatar">{{ ini() }}</span>
          <div class="who">
            <strong>{{ auth.usuario()?.nombres }}</strong>
            <small>{{ rolTexto() }}</small>
          </div>
          <button class="out" (click)="auth.logout()" title="Cerrar sesión" aria-label="Cerrar sesión"><app-icon name="logout" /></button>
        </div>
      </aside>

      <main><router-outlet /></main>
    </div>
  `,
  styles: [`
    .shell { display: grid; grid-template-columns: 250px 1fr; min-height: 100vh; }
    .side { background: var(--ink); color: #c9d3ea; display: flex; flex-direction: column; padding: 20px 14px; position: sticky; top: 0; height: 100vh; }
    .brand { display: flex; align-items: center; gap: 12px; padding: 4px 8px 22px; color: #fff; }
    .brand strong { font-family: var(--font-head); font-size: 1.15rem; display: block; line-height: 1.1; }
    .brand small { color: #8fa0c4; font-size: .75rem; }
    .logo { width: 38px; height: 38px; border-radius: 11px; background: var(--cobalt); color: #fff; display: grid; place-items: center; font-family: var(--font-head); font-weight: 800; font-size: .95rem; letter-spacing: .02em; }
    nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
    nav a { display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 11px; color: #c9d3ea; font-weight: 500; }
    nav a:hover { background: rgba(255,255,255,.07); }
    nav a.active { background: #fff; color: var(--ink); font-weight: 600; }
    .user { display: flex; align-items: center; gap: 10px; padding: 12px 8px 0; border-top: 1px solid rgba(255,255,255,.1); }
    .user .avatar { background: var(--cobalt); color: #fff; }
    .who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .who strong { color: #fff; font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .who small { color: #8fa0c4; font-size: .75rem; }
    .out { background: transparent; border: 0; color: #c9d3ea; cursor: pointer; padding: 8px; border-radius: 9px; }
    .out:hover { background: rgba(255,255,255,.1); color: #fff; }
    main { min-width: 0; }
    .topbar, .scrim { display: none; }
    @media (max-width: 900px) {
      .shell { grid-template-columns: 1fr; }
      .topbar { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--ink); color: #fff; position: sticky; top: 0; z-index: 20; }
      .topbar .btn { color: #fff; }
      .brand-mini { display: flex; align-items: center; gap: 10px; font-family: var(--font-head); font-weight: 700; }
      .brand-mini .logo { width: 30px; height: 30px; font-size: .75rem; border-radius: 9px; }
      .side { position: fixed; left: 0; top: 0; bottom: 0; width: 270px; z-index: 40; transform: translateX(-100%); transition: transform .2s; }
      .side.open { transform: none; }
      .scrim { display: block; position: fixed; inset: 0; background: rgba(15,27,51,.5); z-index: 30; }
    }
  `]
})
export class ShellComponent {
  auth = inject(AuthService);
  private router = inject(Router);
  abierto = signal(false);

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.abierto.set(false));
  }

  ini = computed(() => iniciales((this.auth.usuario()?.nombres ?? '') + ' ' + (this.auth.usuario()?.apellidos ?? '')));
  rolTexto = computed(() => ({ ADMIN: 'Administrador', DOCENTE: 'Docente', ESTUDIANTE: 'Estudiante' } as Record<string, string>)[this.auth.rol() ?? ''] ?? '');

  items = computed<Item[]>(() => {
    const base: Item[] = [{ ruta: '/dashboard', texto: 'Inicio', icono: 'home' }];
    switch (this.auth.rol()) {
      case 'ESTUDIANTE':
        return [...base, { ruta: '/escanear', texto: 'Escanear QR', icono: 'scan' }, { ruta: '/mis-asistencias', texto: 'Mis asistencias', icono: 'check-circle' }];
      case 'DOCENTE':
        return [...base, { ruta: '/sesiones', texto: 'Sesiones', icono: 'calendar' }, { ruta: '/cursos', texto: 'Cursos', icono: 'book' }];
      case 'ADMIN':
        return [...base, { ruta: '/sesiones', texto: 'Sesiones', icono: 'calendar' }, { ruta: '/cursos', texto: 'Cursos', icono: 'book' }, { ruta: '/usuarios', texto: 'Usuarios', icono: 'users' }];
      default:
        return base;
    }
  });
}
