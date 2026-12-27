import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { Rol, Usuario } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errMsg, iniciales } from '../core/util';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1>Usuarios</h1><p class="sub">Administra docentes, estudiantes y administradores.</p></div>
        <button class="btn btn-primary" (click)="nuevo()"><app-icon name="plus" /> Nuevo usuario</button>
      </div>

      <div class="chips" style="margin-bottom:16px">
        @for (c of chips; track c.v) { <button class="chip" [class.active]="filtro() === c.v" (click)="filtro.set(c.v)">{{ c.t }}</button> }
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Usuario</th><th>Código</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              @for (u of visibles(); track u.id) {
                <tr>
                  <td><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="avatar">{{ ini(u.apellidos + ' ' + u.nombres) }}</span> {{ u.apellidos }}, {{ u.nombres }}</div></td>
                  <td class="mono">{{ u.codigo }}</td>
                  <td class="muted">{{ u.email }}</td>
                  <td><span class="badge" [class.b-info]="u.rol !== 'ESTUDIANTE'" [class.b-muted]="u.rol === 'ESTUDIANTE'">{{ u.rol === 'ADMIN' ? 'Administrador' : u.rol === 'DOCENTE' ? 'Docente' : 'Estudiante' }}</span></td>
                  <td><span class="badge" [class.b-ok]="u.activo" [class.b-bad]="!u.activo">{{ u.activo ? 'Activo' : 'Desactivado' }}</span></td>
                  <td style="text-align:right" class="nowrap">
                    <button class="btn btn-quiet btn-sm" (click)="editar(u)" aria-label="Editar"><app-icon name="edit" /></button>
                    <button class="btn btn-quiet btn-sm" (click)="alternar(u)">{{ u.activo ? 'Desactivar' : 'Activar' }}</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (modal()) {
      <div class="modal-back" (click)="modal.set(false)">
        <form class="modal stack" (click)="$event.stopPropagation()" (ngSubmit)="guardar()">
          <h2>{{ editId ? 'Editar usuario' : 'Nuevo usuario' }}</h2>
          <div class="grid cols-2">
            <div class="field"><label for="un">Nombres</label><input id="un" class="input" name="nombres" [(ngModel)]="f.nombres" required></div>
            <div class="field"><label for="ua">Apellidos</label><input id="ua" class="input" name="apellidos" [(ngModel)]="f.apellidos" required></div>
            <div class="field"><label for="uc">Código</label><input id="uc" class="input" name="codigo" [(ngModel)]="f.codigo" required></div>
            <div class="field"><label for="ur">Rol</label>
              <select id="ur" class="select" name="rol" [(ngModel)]="f.rol">
                <option value="ESTUDIANTE">Estudiante</option><option value="DOCENTE">Docente</option><option value="ADMIN">Administrador</option>
              </select>
            </div>
          </div>
          <div class="field"><label for="ue">Correo</label><input id="ue" class="input" type="email" name="email" [(ngModel)]="f.email" required></div>
          <div class="field"><label for="up">Contraseña</label><input id="up" class="input" type="password" name="password" [(ngModel)]="f.password" [required]="!editId" autocomplete="new-password">
            @if (editId) { <span class="hint">Déjala vacía para conservar la actual.</span> }
          </div>
          <div class="modal-actions">
            <button type="button" class="btn" (click)="modal.set(false)">Cancelar</button>
            <button class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    }
  `
})
export class UsuariosComponent implements OnInit {
  private api = inject(Api);
  private toast = inject(ToastService);
  usuarios = signal<Usuario[]>([]);
  modal = signal(false);
  filtro = signal<'TODOS' | Rol>('TODOS');
  chips: { v: 'TODOS' | Rol; t: string }[] = [
    { v: 'TODOS', t: 'Todos' }, { v: 'ESTUDIANTE', t: 'Estudiantes' }, { v: 'DOCENTE', t: 'Docentes' }, { v: 'ADMIN', t: 'Administradores' }
  ];
  ini = iniciales;
  editId: number | null = null;
  f = this.vacio();

  ngOnInit() { this.cargar(); }
  cargar() { this.api.usuarios().subscribe(u => this.usuarios.set(u)); }
  visibles() { const f = this.filtro(); return this.usuarios().filter(u => f === 'TODOS' || u.rol === f); }

  nuevo() { this.editId = null; this.f = this.vacio(); this.modal.set(true); }
  editar(u: Usuario) { this.editId = u.id; this.f = { codigo: u.codigo, nombres: u.nombres, apellidos: u.apellidos, email: u.email, password: '', rol: u.rol, activo: u.activo }; this.modal.set(true); }

  guardar() {
    const obs = this.editId ? this.api.actualizarUsuario(this.editId, this.f) : this.api.crearUsuario(this.f);
    obs.subscribe({ next: () => { this.toast.ok('Usuario guardado'); this.modal.set(false); this.cargar(); }, error: e => this.toast.error(errMsg(e)) });
  }

  alternar(u: Usuario) {
    this.api.actualizarUsuario(u.id, { ...u, password: '', activo: !u.activo }).subscribe({
      next: () => { this.toast.ok(u.activo ? 'Usuario desactivado' : 'Usuario activado'); this.cargar(); },
      error: e => this.toast.error(errMsg(e))
    });
  }

  private vacio() { return { codigo: '', nombres: '', apellidos: '', email: '', password: '', rol: 'ESTUDIANTE' as Rol, activo: true }; }
}
