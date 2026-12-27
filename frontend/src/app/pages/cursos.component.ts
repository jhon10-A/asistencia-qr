import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Curso } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errMsg } from '../core/util';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-cursos',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1>Cursos</h1><p class="sub">Crea tus cursos y matricula a tus estudiantes para que las faltas se calculen solas.</p></div>
        <button class="btn btn-primary" (click)="abrir.set(true)"><app-icon name="plus" /> Nuevo curso</button>
      </div>

      <div class="grid cols-2">
        @for (c of cursos(); track c.id) {
          <a class="card card-pad curso" [routerLink]="['/cursos', c.id]">
            <span class="code">{{ c.codigo }}</span>
            <h3>{{ c.nombre }}</h3>
            <p class="muted small">{{ c.descripcion || 'Sin descripción' }}</p>
            <div class="row foot"><app-icon name="users" /> <strong>{{ c.totalEstudiantes }}</strong> <span class="muted">estudiantes matriculados</span><span class="spacer"></span><app-icon name="arrow" /></div>
          </a>
        } @empty {
          <div class="card empty" style="grid-column: 1 / -1"><h3>Todavía no tienes cursos</h3><p>Crea el primero para empezar a tomar asistencia.</p></div>
        }
      </div>
    </div>

    @if (abrir()) {
      <div class="modal-back" (click)="abrir.set(false)">
        <form class="modal stack" (click)="$event.stopPropagation()" (ngSubmit)="crear()">
          <h2>Nuevo curso</h2>
          <div class="field"><label for="cc">Código</label><input id="cc" class="input" name="codigo" [(ngModel)]="f.codigo" placeholder="GPTI-701" required></div>
          <div class="field"><label for="cn">Nombre</label><input id="cn" class="input" name="nombre" [(ngModel)]="f.nombre" required></div>
          <div class="field"><label for="cd">Descripción (opcional)</label><input id="cd" class="input" name="descripcion" [(ngModel)]="f.descripcion"></div>
          <div class="modal-actions">
            <button type="button" class="btn" (click)="abrir.set(false)">Cancelar</button>
            <button class="btn btn-primary">Crear curso</button>
          </div>
        </form>
      </div>
    }
  `,
  styles: [`
    .curso { display: flex; flex-direction: column; gap: 8px; color: inherit; transition: border-color .15s, box-shadow .15s; }
    .curso:hover { border-color: #b9c8f7; box-shadow: 0 6px 20px rgba(36,87,245,.08); }
    .code { align-self: flex-start; background: var(--cobalt-soft); color: var(--cobalt-dark); font-weight: 700; font-size: .78rem; padding: 3px 10px; border-radius: 8px; }
    .foot { margin-top: 10px; padding-top: 12px; border-top: 1px solid var(--line); gap: 8px; }
  `]
})
export class CursosComponent implements OnInit {
  private api = inject(Api);
  private toast = inject(ToastService);
  cursos = signal<Curso[]>([]);
  abrir = signal(false);
  f = { codigo: '', nombre: '', descripcion: '' };

  ngOnInit() { this.cargar(); }
  cargar() { this.api.cursos().subscribe(c => this.cursos.set(c)); }

  crear() {
    this.api.crearCurso(this.f).subscribe({
      next: () => { this.toast.ok('Curso creado'); this.abrir.set(false); this.f = { codigo: '', nombre: '', descripcion: '' }; this.cargar(); },
      error: e => this.toast.error(errMsg(e))
    });
  }
}
