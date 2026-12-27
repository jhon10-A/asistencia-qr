import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { MiAsistencia } from '../core/models';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-mis-asistencias',
  standalone: true,
  imports: [DatePipe, RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1>Mis asistencias</h1><p class="sub">Todo lo que has registrado con QR.</p></div>
        <a routerLink="/escanear" class="btn btn-primary"><app-icon name="scan" /> Escanear QR</a>
      </div>

      <div class="grid cols-3" style="margin-bottom:16px">
        <div class="card card-pad"><div class="n">{{ lista().length }}</div><span class="muted">Registros</span></div>
        <div class="card card-pad"><div class="n ok">{{ presentes() }}</div><span class="muted">Presentes</span></div>
        <div class="card card-pad"><div class="n warn">{{ lista().length - presentes() }}</div><span class="muted">Tardanzas</span></div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Sesión</th><th>Curso</th><th>Fecha</th><th>Registro</th><th>Estado</th></tr></thead>
            <tbody>
              @for (a of lista(); track a.id) {
                <tr>
                  <td><strong>{{ a.sesion }}</strong></td>
                  <td class="muted">{{ a.curso || 'Evento' }}</td>
                  <td class="mono">{{ a.fechaSesion | date: 'dd/MM/yyyy' }}</td>
                  <td class="mono">{{ a.fechaHora | date: 'HH:mm:ss' }}</td>
                  <td><span class="badge" [class.b-ok]="a.estado === 'PRESENTE'" [class.b-warn]="a.estado === 'TARDANZA'">{{ a.estado === 'PRESENTE' ? 'Presente' : 'Tardanza' }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="5"><div class="empty"><h3>Aún no registras asistencias</h3><p>Cuando escanees el QR de una clase aparecerá aquí.</p></div></td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`.n { font-family: var(--font-head); font-size: 2.3rem; font-weight: 800; line-height: 1; margin-bottom: 4px; } .n.ok { color: var(--ok); } .n.warn { color: var(--warn); }`]
})
export class MisAsistenciasComponent implements OnInit {
  private api = inject(Api);
  lista = signal<MiAsistencia[]>([]);
  presentes = computed(() => this.lista().filter(a => a.estado === 'PRESENTE').length);
  ngOnInit() { this.api.misAsistencias().subscribe(l => this.lista.set(l)); }
}
