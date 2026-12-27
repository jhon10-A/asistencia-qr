import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { RegistroResultado } from '../core/models';
import { errMsg } from '../core/util';
import { IconComponent } from '../shared/icon.component';

/** Página a la que lleva el QR: registra la asistencia automáticamente. */
@Component({
  selector: 'app-asistir',
  standalone: true,
  imports: [DatePipe, RouterLink, IconComponent],
  template: `
    <div class="wrap">
      @switch (estado()) {
        @case ('cargando') {
          <div class="card box"><div class="spin"></div><h2>Registrando tu asistencia…</h2></div>
        }
        @case ('ok') {
          @if (r(); as r) {
            <div class="card box" [class.tarde]="r.estado === 'TARDANZA'">
              <div class="seal" [class.tarde]="r.estado === 'TARDANZA'">
                <svg viewBox="0 0 52 52" width="64" height="64"><path d="M14 27l8 8 16-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="tick"/></svg>
              </div>
              <h1>{{ r.yaRegistrado ? 'Ya estabas registrado' : r.estado === 'TARDANZA' ? 'Registrado con tardanza' : '¡Presente!' }}</h1>
              <p class="muted">{{ r.sesion }}@if (r.curso) { · {{ r.curso }} }</p>
              <div class="hora mono">{{ r.fechaHora | date: 'HH:mm:ss' }}</div>
              <span class="badge" [class.b-ok]="r.estado === 'PRESENTE'" [class.b-warn]="r.estado === 'TARDANZA'">{{ r.estado === 'PRESENTE' ? 'Presente' : 'Tardanza' }}</span>
              <a routerLink="/mis-asistencias" class="btn btn-dark btn-block" style="margin-top:12px">Ver mis asistencias</a>
            </div>
          }
        }
        @case ('error') {
          <div class="card box">
            <div class="seal bad"><app-icon name="x" [size]="34" /></div>
            <h1>No se pudo registrar</h1>
            <p class="msg">{{ mensaje() }}</p>
            <div class="stack" style="width:100%;margin-top:8px">
              <a routerLink="/escanear" class="btn btn-primary btn-block"><app-icon name="scan" /> Escanear de nuevo</a>
              <a routerLink="/dashboard" class="btn btn-block">Ir al inicio</a>
            </div>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .wrap { min-height: 80vh; display: grid; place-items: center; padding: 24px 16px; }
    .box { width: 100%; max-width: 420px; padding: 36px 28px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
    .seal { width: 96px; height: 96px; border-radius: 50%; background: var(--ok); display: grid; place-items: center; color: #fff; margin-bottom: 8px; animation: pop .5s cubic-bezier(.2,1.4,.4,1); }
    .seal.tarde { background: #f5a524; } .seal.bad { background: var(--bad); }
    .tick { stroke-dasharray: 48; stroke-dashoffset: 48; animation: draw .45s .25s forwards ease-out; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } }
    .hora { font-family: var(--font-head); font-size: 2.6rem; font-weight: 800; margin: 6px 0 2px; }
    .msg { color: var(--muted); max-width: 32ch; }
    .spin { width: 44px; height: 44px; border-radius: 50%; border: 4px solid var(--cobalt-soft); border-top-color: var(--cobalt); animation: rot .8s linear infinite; }
    @keyframes rot { to { transform: rotate(360deg); } }
  `]
})
export class AsistirComponent implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  estado = signal<'cargando' | 'ok' | 'error'>('cargando');
  r = signal<RegistroResultado | null>(null);
  mensaje = signal('');

  ngOnInit() {
    const q = this.route.snapshot.queryParamMap;
    const s = Number(q.get('s'));
    const t = q.get('t');
    if (!s || !t) { this.router.navigate(['/escanear']); return; }
    this.api.registrar(s, t).subscribe({
      next: r => { this.r.set(r); this.estado.set('ok'); },
      error: e => { this.mensaje.set(errMsg(e)); this.estado.set('error'); }
    });
  }
}
