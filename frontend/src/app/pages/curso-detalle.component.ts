import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { CursoDetalle, MatriculaResultado } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errMsg, iniciales } from '../core/util';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-curso-detalle',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    <div class="page">
      <a routerLink="/cursos" class="small back"><app-icon name="back" [size]="16" /> Cursos</a>
      @if (data(); as d) {
        <div class="page-head">
          <div><h1>{{ d.curso.nombre }}</h1><p class="sub">{{ d.curso.codigo }} · {{ d.curso.docente }}</p></div>
          <a class="btn btn-primary" routerLink="/sesiones"><app-icon name="calendar" /> Crear sesión</a>
        </div>

        <div class="grid cols-2 top">
          <form class="card card-pad stack" (ngSubmit)="matricular()">
            <div><h2>Matricular estudiantes</h2><p class="muted small">Pega códigos o correos, uno por línea o separados por comas. Puedes agregar a todo el salón de una vez.</p></div>
            <textarea class="textarea" name="ids" [(ngModel)]="ids" placeholder="DEMO01&#10;DEMO02&#10;estudiante04@example.com"></textarea>
            <button class="btn btn-dark" [disabled]="!ids.trim()"><app-icon name="plus" /> Matricular</button>
            @if (resultado(); as r) {
              <div class="res">
                <span class="badge b-ok">{{ r.agregados }} agregados</span>
                @if (r.omitidos.length) { <span class="badge b-muted" title="Ya matriculados o no son estudiantes">{{ r.omitidos.length }} omitidos</span> }
                @if (r.noEncontrados.length) { <span class="badge b-bad">No encontrados: {{ r.noEncontrados.join(', ') }}</span> }
              </div>
            }
          </form>

          <div class="card card-pad stat">
            <div class="big">{{ d.estudiantes.length }}</div>
            <p class="muted">estudiantes matriculados</p>
            <p class="small muted">Quienes no escaneen el QR durante una sesión aparecerán como falta al cerrarla.</p>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h2>Lista de estudiantes</h2></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Estudiante</th><th>Código</th><th>Correo</th><th></th></tr></thead>
              <tbody>
                @for (e of d.estudiantes; track e.id) {
                  <tr>
                    <td><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="avatar">{{ ini(e.apellidos + ' ' + e.nombres) }}</span> {{ e.apellidos }}, {{ e.nombres }}</div></td>
                    <td class="mono">{{ e.codigo }}</td>
                    <td class="muted">{{ e.email }}</td>
                    <td style="text-align:right"><button class="btn btn-quiet btn-sm btn-danger" (click)="quitar(e.id)" title="Quitar del curso" aria-label="Quitar del curso"><app-icon name="trash" /></button></td>
                  </tr>
                } @empty {
                  <tr><td colspan="4"><div class="empty"><h3>Sin estudiantes</h3><p>Matricula a tu salón con la caja de arriba.</p></div></td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .back { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 14px; }
    .top { margin-bottom: 16px; grid-template-columns: 1.4fr 1fr; align-items: stretch; }
    .res { display: flex; flex-wrap: wrap; gap: 8px; }
    .stat { display: flex; flex-direction: column; justify-content: center; text-align: center; gap: 6px; }
    .big { font-family: var(--font-head); font-size: 4.5rem; font-weight: 800; line-height: 1; color: var(--cobalt); }
    @media (max-width: 860px) { .top { grid-template-columns: 1fr; } }
  `]
})
export class CursoDetalleComponent implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  data = signal<CursoDetalle | null>(null);
  resultado = signal<MatriculaResultado | null>(null);
  ids = '';
  ini = iniciales;
  private id = Number(this.route.snapshot.paramMap.get('id'));

  ngOnInit() { this.cargar(); }
  cargar() { this.api.curso(this.id).subscribe({ next: d => this.data.set(d), error: e => this.toast.error(errMsg(e)) }); }

  matricular() {
    this.api.matricular(this.id, this.ids).subscribe({
      next: r => { this.resultado.set(r); if (r.agregados) this.ids = ''; this.cargar(); },
      error: e => this.toast.error(errMsg(e))
    });
  }

  quitar(usuarioId: number) {
    this.api.quitarEstudiante(this.id, usuarioId).subscribe({ next: () => { this.toast.ok('Estudiante retirado del curso'); this.cargar(); }, error: e => this.toast.error(errMsg(e)) });
  }
}
