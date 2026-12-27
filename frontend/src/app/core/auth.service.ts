import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { Api } from './api.service';
import { AuthResponse, Rol, Usuario } from './models';

const KEY_TOKEN = 'qr_token';
const KEY_USER = 'qr_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(Api);
  private router = inject(Router);

  readonly usuario = signal<Usuario | null>(this.leerUsuario());
  readonly logueado = computed(() => this.usuario() !== null);
  readonly rol = computed(() => this.usuario()?.rol ?? null);

  get token(): string | null { return localStorage.getItem(KEY_TOKEN); }

  login(email: string, password: string) { return this.api.login(email, password).pipe(tap(r => this.guardar(r))); }
  registro(b: { codigo: string; nombres: string; apellidos: string; email: string; password: string }) {
    return this.api.registro(b).pipe(tap(r => this.guardar(r)));
  }

  tieneRol(...roles: Rol[]): boolean { const r = this.rol(); return r !== null && roles.includes(r); }

  logout(returnUrl?: string) {
    localStorage.removeItem(KEY_TOKEN);
    localStorage.removeItem(KEY_USER);
    this.usuario.set(null);
    this.router.navigate(['/login'], returnUrl ? { queryParams: { returnUrl } } : {});
  }

  private guardar(r: AuthResponse) {
    localStorage.setItem(KEY_TOKEN, r.token);
    localStorage.setItem(KEY_USER, JSON.stringify(r.usuario));
    this.usuario.set(r.usuario);
  }

  private leerUsuario(): Usuario | null {
    try { return JSON.parse(localStorage.getItem(KEY_USER) ?? 'null'); } catch { return null; }
  }
}
