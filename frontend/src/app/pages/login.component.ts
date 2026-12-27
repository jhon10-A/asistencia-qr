import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errMsg } from '../core/util';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="wrap">
      <section class="hero">
        <div class="brand"><span class="logo">QR</span> Asistencia UNAMBA</div>
        <div class="pitch">
          <h1>Pasa lista en lo que tarda un escaneo.</h1>
          <p>El docente proyecta un código que cambia cada pocos segundos. Cada estudiante lo escanea con su celular y queda registrado al instante, una sola vez por sesión.</p>
          <div class="demo">
            <span>Cuentas de prueba</span>
            <button type="button" (click)="demo('docente@example.com', 'docente123')">Docente</button>
            <button type="button" (click)="demo('estudiante01@example.com', 'estudiante123')">Estudiante</button>
            <button type="button" (click)="demo('admin@example.com', 'admin123')">Administrador</button>
          </div>
        </div>
        <small>Gerencia de Proyectos de Tecnologías de Información · Ingeniería Informática y de Sistemas</small>
      </section>

      <section class="panel">
        <form class="form" (ngSubmit)="enviar()">
          <div class="seg" role="tablist">
            <button type="button" [class.on]="!registro()" (click)="registro.set(false)">Ingresar</button>
            <button type="button" [class.on]="registro()" (click)="registro.set(true)">Crear cuenta</button>
          </div>
          <h2>{{ registro() ? 'Crea tu cuenta de estudiante' : 'Ingresa a tu cuenta' }}</h2>

          @if (registro()) {
            <div class="grid cols-2">
              <div class="field"><label for="n">Nombres</label><input id="n" class="input" name="nombres" [(ngModel)]="f.nombres" required></div>
              <div class="field"><label for="a">Apellidos</label><input id="a" class="input" name="apellidos" [(ngModel)]="f.apellidos" required></div>
            </div>
            <div class="field"><label for="c">Código de estudiante</label><input id="c" class="input" name="codigo" [(ngModel)]="f.codigo" required></div>
          }
          <div class="field"><label for="e">Correo</label><input id="e" class="input" type="email" name="email" [(ngModel)]="f.email" autocomplete="username" required></div>
          <div class="field"><label for="p">Contraseña</label><input id="p" class="input" type="password" name="password" [(ngModel)]="f.password" autocomplete="current-password" required></div>

          @if (error()) { <div class="error"><app-icon name="alert" /> {{ error() }}</div> }
          <button class="btn btn-primary btn-lg btn-block" [disabled]="cargando()">
            {{ cargando() ? 'Un momento…' : registro() ? 'Crear cuenta' : 'Ingresar' }}
          </button>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .wrap { display: grid; grid-template-columns: 1.1fr 1fr; min-height: 100vh; }
    .hero { background: var(--ink); color: #fff; padding: 40px 56px; display: flex; flex-direction: column; justify-content: space-between; gap: 32px;
      background-image: radial-gradient(circle at 85% 8%, rgba(36,87,245,.45), transparent 40%); }
    .brand { display: flex; align-items: center; gap: 12px; font-family: var(--font-head); font-weight: 700; font-size: 1.15rem; }
    .logo { width: 40px; height: 40px; border-radius: 11px; background: var(--cobalt); display: grid; place-items: center; font-weight: 800; font-size: .95rem; }
    .pitch h1 { font-size: clamp(2.2rem, 4.2vw, 3.6rem); font-weight: 800; line-height: 1.03; max-width: 15ch; }
    .pitch p { margin-top: 20px; color: #b7c3df; max-width: 46ch; font-size: 1.05rem; }
    .demo { margin-top: 32px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .demo span { color: #8fa0c4; font-size: .85rem; margin-right: 4px; }
    .demo button { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.18); color: #fff; padding: 7px 14px; border-radius: 999px; font-weight: 600; cursor: pointer; }
    .demo button:hover { background: rgba(255,255,255,.18); }
    .hero small { color: #8fa0c4; }
    .panel { display: grid; place-items: center; padding: 32px 24px; }
    .form { width: 100%; max-width: 400px; display: flex; flex-direction: column; gap: 16px; }
    .seg { align-self: flex-start; }
    .error { display: flex; gap: 8px; align-items: center; background: var(--bad-soft); color: var(--bad); padding: 10px 12px; border-radius: 10px; font-size: .9rem; font-weight: 500; }
    @media (max-width: 860px) { .wrap { grid-template-columns: 1fr; } .hero { padding: 28px 24px; gap: 20px; } .pitch h1 { font-size: 2rem; } }
  `]
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  registro = signal(false);
  cargando = signal(false);
  error = signal('');
  f = { nombres: '', apellidos: '', codigo: '', email: '', password: '' };

  constructor() {
    if (this.auth.logueado() && this.auth.token) this.router.navigateByUrl('/dashboard');
  }

  demo(email: string, password: string) { this.registro.set(false); this.f.email = email; this.f.password = password; this.enviar(); }

  enviar() {
    this.error.set('');
    this.cargando.set(true);
    const obs = this.registro() ? this.auth.registro(this.f) : this.auth.login(this.f.email, this.f.password);
    obs.subscribe({
      next: () => {
        // Si venía de escanear un QR, vuelve a esa página para registrar la asistencia
        const destino = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(destino);
      },
      error: e => { this.error.set(errMsg(e)); this.cargando.set(false); }
    });
  }
}
