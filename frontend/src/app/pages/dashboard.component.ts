import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Dashboard } from '../core/models';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1>Hola, {{ auth.usuario()?.nombres?.split(' ')?.[0] }}</h1>
          <p class="sub">{{ esEstudiante() ? 'Tu resumen de asistencia.' : 'Así va la asistencia en tus clases y eventos.' }}</p>
        </div>
        @if (esEstudiante()) {
          <a routerLink="/escanear" class="btn btn-primary btn-lg"><app-icon name="scan" [size]="20" /> Escanear QR</a>
        } @else {
          <a routerLink="/sesiones" class="btn btn-primary"><app-icon name="plus" /> Nueva sesión</a>
        }
      </div>

      @if (d(); as d) {
        @if (abierta(); as ab) {
          <a class="live" [routerLink]="esEstudiante() ? '/escanear' : ['/sesiones', ab.id]">
            <span class="badge b-ok"><span class="dot pulse"></span> En curso</span>
            <strong>{{ ab.titulo }}</strong>
            <span class="spacer"></span>
            <span class="go">{{ esEstudiante() ? 'Escanear para registrarte' : 'Abrir panel y QR' }} <app-icon name="arrow" /></span>
          </a>
        }

        @if (esEstudiante()) {
          <div class="grid cols-2 stu">
            <div class="card card-pad pct">
              <svg viewBox="0 0 120 120" width="150" height="150" role="img" [attr.aria-label]="d.porcentaje + '% de asistencia'">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#e8ecf5" stroke-width="12" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--cobalt)" stroke-width="12" stroke-linecap="round"
                  [attr.stroke-dasharray]="326.7" [attr.stroke-dashoffset]="326.7 * (1 - d.porcentaje / 100)" transform="rotate(-90 60 60)" />
                <text x="60" y="68" text-anchor="middle" font-size="26" font-weight="800" font-family="Bricolage Grotesque, sans-serif" fill="#0f1b33">{{ d.porcentaje }}%</text>
              </svg>
              <div><h3>Asistencia</h3><p class="muted">Sobre las clases ya cerradas de tus cursos.</p></div>
            </div>
            <div class="grid cols-3 mini">
              <div class="card card-pad"><div class="num ok">{{ d.presentes }}</div><div class="muted">Presentes</div></div>
              <div class="card card-pad"><div class="num warn">{{ d.tardanzas }}</div><div class="muted">Tardanzas</div></div>
              <div class="card card-pad"><div class="num bad">{{ d.faltas }}</div><div class="muted">Faltas</div></div>
            </div>
          </div>
        } @else {
          <div class="grid cols-4">
            <div class="card card-pad"><div class="num">{{ d.sesiones }}</div><div class="muted">Sesiones</div></div>
            <div class="card card-pad"><div class="num">{{ d.cursos }}</div><div class="muted">Cursos</div></div>
            <div class="card card-pad"><div class="num ok">{{ d.presentes + d.tardanzas }}</div><div class="muted">Asistencias registradas</div></div>
            <div class="card card-pad">
              @if (auth.rol() === 'ADMIN') { <div class="num">{{ d.usuarios }}</div><div class="muted">Usuarios</div> }
              @else { <div class="num warn">{{ d.tardanzas }}</div><div class="muted">Tardanzas</div> }
            </div>
          </div>
        }

        <div class="card recent">
          <div class="card-head"><h2>{{ esEstudiante() ? 'Tus próximas sesiones' : 'Sesiones recientes' }}</h2>
            @if (!esEstudiante()) { <a routerLink="/sesiones" class="small">Ver todas</a> }
            @else { <a routerLink="/mis-asistencias" class="small">Ver mi historial</a> }
          </div>
          @for (s of d.recientes; track s.id) {
            <div class="item">
              <div class="when"><strong>{{ s.fechaInicio | date: 'dd' }}</strong><span>{{ s.fechaInicio | date: 'MMM' }}</span></div>
              <div class="info">
                <strong>{{ s.titulo }}</strong>
                <span class="muted small">{{ s.cursoNombre || 'Evento universitario' }} · {{ s.fechaInicio | date: 'HH:mm' }}{{ s.lugar ? ' · ' + s.lugar : '' }}</span>
              </div>
              <span class="badge" [class.b-ok]="s.estado === 'ABIERTA'" [class.b-info]="s.estado === 'PROGRAMADA'" [class.b-muted]="s.estado === 'CERRADA'">{{ s.estado === 'ABIERTA' ? 'Abierta' : s.estado === 'PROGRAMADA' ? 'Programada' : 'Cerrada' }}</span>
              @if (!esEstudiante()) { <a class="btn btn-sm" [routerLink]="['/sesiones', s.id]">Abrir</a> }
            </div>
          } @empty {
            <div class="empty"><h3>Aún no hay sesiones</h3><p>Cuando haya clases o eventos aparecerán aquí.</p></div>
          }
        </div>
      } @else {
        <div class="muted">Cargando…</div>
      }
    </div>
  `,
  styles: [`
    .num { font-family: var(--font-head); font-size: 2.3rem; font-weight: 800; line-height: 1; margin-bottom: 6px; }
    .num.ok { color: var(--ok); } .num.warn { color: var(--warn); } .num.bad { color: var(--bad); }
    .live { display: flex; align-items: center; gap: 14px; background: var(--ink); color: #fff; padding: 14px 18px; border-radius: 16px; margin-bottom: 16px; flex-wrap: wrap; }
    .live:hover { background: var(--ink-2); }
    .go { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
    .stu { margin-bottom: 0; }
    .pct { display: flex; align-items: center; gap: 20px; }
    .mini { grid-template-columns: repeat(3, 1fr); }
    .recent { margin-top: 16px; overflow: hidden; }
    .item { display: flex; align-items: center; gap: 16px; padding: 14px 20px; border-bottom: 1px solid #eef1f6; }
    .item:last-child { border-bottom: 0; }
    .when { width: 46px; text-align: center; background: var(--cobalt-soft); color: var(--cobalt-dark); border-radius: 12px; padding: 6px 0; display: flex; flex-direction: column; line-height: 1.1; text-transform: capitalize; }
    .when strong { font-family: var(--font-head); font-size: 1.2rem; } .when span { font-size: .72rem; }
    .info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    @media (max-width: 860px) { .mini { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 560px) { .pct { flex-direction: column; text-align: center; } .mini { grid-template-columns: 1fr; } }
  `]
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(Api);
  d = signal<Dashboard | null>(null);
  esEstudiante = computed(() => this.auth.rol() === 'ESTUDIANTE');
  abierta = computed(() => this.d()?.recientes.find(s => s.estado === 'ABIERTA') ?? null);

  ngOnInit() { this.api.dashboard().subscribe(d => this.d.set(d)); }
}
