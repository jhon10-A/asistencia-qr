import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Curso, Sesion, TipoSesion } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ahoraLocalInput, errMsg } from '../core/util';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-sesiones',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1>Sesiones</h1><p class="sub">Cada clase o evento tiene su propio código QR. Ábrelo cuando empiece la sesión.</p></div>
        <button class="btn btn-primary" (click)="nueva()"><app-icon name="plus" /> Nueva sesión</button>
      </div>

      <div class="chips" style="margin-bottom:16px">
        @for (f of filtros; track f.v) { <button class="chip" [class.active]="filtro() === f.v" (click)="filtro.set(f.v)">{{ f.t }}</button> }
      </div>

      <div class="stack">
        @for (s of visibles(); track s.id) {
          <a class="card sesion" [routerLink]="['/sesiones', s.id]">
            <div class="when"><strong>{{ s.fechaInicio | date: 'dd' }}</strong><span>{{ s.fechaInicio | date: 'MMM' }}</span></div>
            <div class="info">
              <strong>{{ s.titulo }}</strong>
              <span class="muted small">
                {{ s.tipo === 'CLASE' ? s.cursoNombre : 'Evento' }} · {{ s.fechaInicio | date: 'HH:mm' }}{{ s.lugar ? ' · ' + s.lugar : '' }} · QR cada {{ s.intervaloQrSegundos }} s
              </span>
            </div>
            <span class="badge" [class.b-ok]="s.estado === 'ABIERTA'" [class.b-info]="s.estado === 'PROGRAMADA'" [class.b-muted]="s.estado === 'CERRADA'">
              @if (s.estado === 'ABIERTA') { <span class="dot pulse"></span> }
              {{ s.estado === 'ABIERTA' ? 'Abierta' : s.estado === 'PROGRAMADA' ? 'Programada' : 'Cerrada' }}
            </span>
            <app-icon name="arrow" />
          </a>
        } @empty {
          <div class="card empty"><h3>No hay sesiones en esta vista</h3><p>Crea una sesión para generar su código QR.</p></div>
        }
      </div>
    </div>

    @if (modal()) {
      <div class="modal-back" (click)="modal.set(false)">
        <form class="modal stack" (click)="$event.stopPropagation()" (ngSubmit)="crear()">
          <h2>Nueva sesión</h2>
          <div class="seg">
            <button type="button" [class.on]="f.tipo === 'CLASE'" (click)="f.tipo = 'CLASE'">Clase</button>
            <button type="button" [class.on]="f.tipo === 'EVENTO'" (click)="f.tipo = 'EVENTO'">Evento</button>
          </div>
          @if (f.tipo === 'CLASE') {
            <div class="field"><label for="sc">Curso</label>
              <select id="sc" class="select" name="cursoId" [(ngModel)]="f.cursoId" required>
                <option [ngValue]="null" disabled>Elige un curso</option>
                @for (c of cursos(); track c.id) { <option [ngValue]="c.id">{{ c.nombre }}</option> }
              </select>
              @if (!cursos().length) { <span class="hint">Primero crea un curso en la sección Cursos.</span> }
            </div>
          } @else {
            <p class="hint">Los eventos están abiertos a cualquier usuario con cuenta: no hace falta matricular.</p>
          }
          <div class="field"><label for="st">Título</label><input id="st" class="input" name="titulo" [(ngModel)]="f.titulo" required placeholder="Sesión 3: Gestión de riesgos"></div>
          <div class="grid cols-2">
            <div class="field"><label for="sf">Inicio</label><input id="sf" class="input" type="datetime-local" name="fecha" [(ngModel)]="f.fechaInicio" required></div>
            <div class="field"><label for="sl">Lugar</label><input id="sl" class="input" name="lugar" [(ngModel)]="f.lugar" placeholder="Aula 204"></div>
            <div class="field"><label for="so">Tolerancia (min)</label><input id="so" class="input" type="number" min="0" max="240" name="tol" [(ngModel)]="f.toleranciaMinutos"><span class="hint">Después de este tiempo cuenta como tardanza.</span></div>
            <div class="field"><label for="si">QR cambia cada (seg)</label><input id="si" class="input" type="number" min="10" max="120" name="int" [(ngModel)]="f.intervaloQrSegundos"><span class="hint">Más corto = más seguro.</span></div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" (click)="modal.set(false)">Cancelar</button>
            <button class="btn btn-primary">Crear sesión</button>
          </div>
        </form>
      </div>
    }
  `,
  styles: [`
    .sesion { display: flex; align-items: center; gap: 16px; padding: 14px 20px; color: inherit; transition: border-color .15s; }
    .sesion:hover { border-color: #b9c8f7; }
    .when { width: 48px; text-align: center; background: var(--cobalt-soft); color: var(--cobalt-dark); border-radius: 12px; padding: 6px 0; display: flex; flex-direction: column; line-height: 1.1; text-transform: capitalize; }
    .when strong { font-family: var(--font-head); font-size: 1.25rem; } .when span { font-size: .72rem; }
    .info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  `]
})
export class SesionesComponent implements OnInit {
  private api = inject(Api);
  private router = inject(Router);
  private toast = inject(ToastService);

  sesiones = signal<Sesion[]>([]);
  cursos = signal<Curso[]>([]);
  modal = signal(false);
  filtro = signal<'TODAS' | 'ABIERTA' | 'PROGRAMADA' | 'CERRADA'>('TODAS');
  filtros = [
    { v: 'TODAS' as const, t: 'Todas' }, { v: 'ABIERTA' as const, t: 'Abiertas' },
    { v: 'PROGRAMADA' as const, t: 'Programadas' }, { v: 'CERRADA' as const, t: 'Cerradas' }
  ];
  f = this.vacio();

  ngOnInit() {
    this.api.sesiones().subscribe(s => this.sesiones.set(s));
    this.api.cursos().subscribe(c => this.cursos.set(c));
  }

  visibles() { const f = this.filtro(); return this.sesiones().filter(s => f === 'TODAS' || s.estado === f); }

  nueva() { this.f = this.vacio(); this.modal.set(true); }

  crear() {
    const b = { ...this.f, cursoId: this.f.tipo === 'CLASE' ? this.f.cursoId : null };
    this.api.crearSesion(b).subscribe({
      next: s => { this.toast.ok('Sesión creada'); this.modal.set(false); this.router.navigate(['/sesiones', s.id]); },
      error: e => this.toast.error(errMsg(e))
    });
  }

  private vacio() {
    return { tipo: 'CLASE' as TipoSesion, cursoId: null as number | null, titulo: '', lugar: '', fechaInicio: ahoraLocalInput(), toleranciaMinutos: 10, intervaloQrSegundos: 30 };
  }
}
