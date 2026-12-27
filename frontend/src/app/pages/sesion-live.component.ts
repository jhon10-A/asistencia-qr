import { DatePipe } from '@angular/common';
import { Component, DestroyRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { EMPTY, catchError, interval, switchMap, timer } from 'rxjs';
import { Api } from '../core/api.service';
import { EstadoFila, Fila, Live } from '../core/models';
import { ToastService } from '../core/toast.service';
import { errMsg, iniciales } from '../core/util';
import { IconComponent } from '../shared/icon.component';

type Filtro = 'TODOS' | 'PRESENTE' | 'TARDANZA' | 'PENDIENTE';

@Component({
  selector: 'app-sesion-live',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, IconComponent],
  template: `
    <div class="page">
      <a routerLink="/sesiones" class="small back"><app-icon name="back" [size]="16" /> Sesiones</a>

      @if (live(); as l) {
        <div class="page-head">
          <div>
            <h1>{{ l.sesion.titulo }}</h1>
            <p class="sub">{{ l.sesion.tipo === 'CLASE' ? l.sesion.cursoNombre : 'Evento universitario' }} · {{ l.sesion.fechaInicio | date: 'dd/MM/yyyy HH:mm' }}{{ l.sesion.lugar ? ' · ' + l.sesion.lugar : '' }}</p>
          </div>
          <div class="row">
            <button class="btn" (click)="exportar()"><app-icon name="download" /> Descargar CSV</button>
            @if (l.sesion.estado === 'ABIERTA') {
              <button class="btn btn-danger" (click)="cerrar()"><app-icon name="stop" /> Cerrar asistencia</button>
            } @else {
              <button class="btn btn-primary" (click)="abrir()"><app-icon name="play" /> {{ l.sesion.estado === 'CERRADA' ? 'Reabrir asistencia' : 'Abrir asistencia' }}</button>
            }
          </div>
        </div>

        <div class="layout">
          <!-- ===== Ticket del QR ===== -->
          <section class="ticket">
            @if (l.sesion.estado === 'ABIERTA' && qrImg()) {
              <div class="ring-wrap">
                <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="56" fill="none" stroke="#e8ecf5" stroke-width="4" />
                  <circle cx="60" cy="60" r="56" fill="none" [attr.stroke]="restante() <= 5 ? '#e5484d' : 'var(--cobalt)'" stroke-width="4" stroke-linecap="round"
                    [attr.stroke-dasharray]="351.9" [attr.stroke-dashoffset]="351.9 * (1 - fraccion())" transform="rotate(-90 60 60)" />
                </svg>
                <img class="qr" [src]="qrImg()" alt="Código QR de asistencia vigente" />
              </div>
              <div class="count" [class.low]="restante() <= 5">Cambia en <strong class="mono">{{ restante().toFixed(0) }}</strong> s</div>
              <button class="btn btn-dark btn-block" (click)="proyector.set(true)"><app-icon name="expand" /> Proyectar en pantalla</button>
              <p class="hint">Quien escanee este código queda registrado. Una captura de pantalla deja de servir en segundos.</p>
            } @else if (l.sesion.estado === 'ABIERTA') {
              <div class="idle"><p>Generando código…</p></div>
            } @else {
              <div class="idle">
                <div class="lock"><app-icon name="clock" [size]="28" /></div>
                <h3>{{ l.sesion.estado === 'CERRADA' ? 'Asistencia cerrada' : 'Asistencia sin abrir' }}</h3>
                <p class="muted">{{ l.sesion.estado === 'CERRADA' ? 'Ya no se aceptan registros. Quienes faltaron aparecen como falta.' : 'Abre la asistencia para mostrar el código QR a tus estudiantes.' }}</p>
                <button class="btn btn-primary" (click)="abrir()"><app-icon name="play" /> {{ l.sesion.estado === 'CERRADA' ? 'Reabrir' : 'Abrir asistencia' }}</button>
              </div>
            }
          </section>

          <!-- ===== Panel en vivo ===== -->
          <section class="board">
            <div class="grid cols-4 counters">
              <div class="card card-pad"><div class="n ok">{{ l.resumen.presentes }}</div><span class="muted">Presentes</span></div>
              <div class="card card-pad"><div class="n warn">{{ l.resumen.tardanzas }}</div><span class="muted">Tardanzas</span></div>
              <div class="card card-pad"><div class="n" [class.bad]="l.sesion.estado === 'CERRADA' && l.resumen.ausentes > 0">{{ l.resumen.ausentes }}</div><span class="muted">{{ l.sesion.estado === 'CERRADA' ? 'Faltas' : 'Pendientes' }}</span></div>
              <div class="card card-pad"><div class="n">{{ l.resumen.porcentaje }}%</div><span class="muted">de {{ l.resumen.esperados }} esperados</span></div>
            </div>
            <div class="bar" aria-hidden="true"><i class="a" [style.width.%]="pct(l.resumen.presentes, l.resumen.esperados)"></i><i class="b" [style.width.%]="pct(l.resumen.tardanzas, l.resumen.esperados)"></i></div>

            <div class="card">
              <div class="card-head">
                <h2>Lista en vivo</h2>
                <span class="small muted row" style="gap:6px"><span class="dot pulse" style="color:var(--ok)"></span> se actualiza sola</span>
              </div>
              <div class="tools">
                <div class="chips">
                  @for (c of chips; track c.v) { <button class="chip" [class.active]="filtro() === c.v" (click)="filtro.set(c.v)">{{ c.t }}</button> }
                </div>
                <input class="input" style="max-width:240px" type="search" placeholder="Buscar nombre o código" [ngModel]="busca()" (ngModelChange)="busca.set($event)" aria-label="Buscar">
              </div>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Estudiante</th><th>Código</th><th>Estado</th><th>Hora</th><th></th></tr></thead>
                  <tbody>
                    @for (f of filas(); track f.usuarioId) {
                      <tr [class.nuevo]="nuevos().has(f.usuarioId)">
                        <td><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="avatar">{{ ini(f.nombre) }}</span> {{ f.nombre }}</div></td>
                        <td class="mono muted">{{ f.codigo }}</td>
                        <td>
                          <span class="badge" [class.b-ok]="f.estado === 'PRESENTE'" [class.b-warn]="f.estado === 'TARDANZA'" [class.b-bad]="f.estado === 'FALTA'" [class.b-muted]="f.estado === 'PENDIENTE'">{{ etiqueta(f.estado) }}</span>
                          @if (f.metodo === 'MANUAL') { <span class="small muted"> · manual</span> }
                        </td>
                        <td class="mono muted">{{ f.fechaHora ? (f.fechaHora | date: 'HH:mm:ss') : '—' }}</td>
                        <td style="text-align:right" class="nowrap">
                          @if (f.fechaHora) {
                            <button class="btn btn-quiet btn-sm btn-danger" (click)="quitar(f)" title="Quitar registro" aria-label="Quitar registro"><app-icon name="x" /></button>
                          } @else if (l.sesion.tipo === 'CLASE') {
                            <button class="btn btn-sm" (click)="marcar(f)">Marcar presente</button>
                          }
                        </td>
                      </tr>
                    } @empty {
                      <tr><td colspan="5"><div class="empty"><h3>{{ l.sesion.estado === 'ABIERTA' ? 'Esperando escaneos…' : 'Sin resultados' }}</h3><p>Los estudiantes aparecerán aquí apenas escaneen el código.</p></div></td></tr>
                    }
                  </tbody>
                </table>
              </div>
              @if (l.sesion.tipo === 'EVENTO') {
                <form class="manual" (ngSubmit)="marcarPorCodigo()">
                  <input class="input" name="cod" [(ngModel)]="codigoManual" placeholder="Registrar manualmente por código o correo" aria-label="Código o correo">
                  <button class="btn" [disabled]="!codigoManual.trim()">Registrar</button>
                </form>
              }
            </div>
          </section>
        </div>

        <!-- ===== Modo proyector ===== -->
        @if (proyector() && qrImg()) {
          <div class="proj" role="dialog" aria-label="Código QR en pantalla completa">
            <button class="btn btn-quiet close" (click)="proyector.set(false)" aria-label="Cerrar"><app-icon name="x" [size]="26" /></button>
            <div class="proj-in">
              <div class="proj-text">
                <h2>{{ l.sesion.titulo }}</h2>
                <p>Escanea con la cámara de tu celular e inicia sesión para registrar tu asistencia.</p>
                <div class="proj-count"><strong class="mono">{{ l.resumen.presentes + l.resumen.tardanzas }}</strong> / {{ l.resumen.esperados }} registrados</div>
                <div class="proj-time" [class.low]="restante() <= 5">El código cambia en <strong class="mono">{{ restante().toFixed(0) }}</strong> s</div>
              </div>
              <div class="ring-wrap big">
                <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="56" fill="none" stroke="#e8ecf5" stroke-width="3" />
                  <circle cx="60" cy="60" r="56" fill="none" [attr.stroke]="restante() <= 5 ? '#e5484d' : 'var(--cobalt)'" stroke-width="3" stroke-linecap="round"
                    [attr.stroke-dasharray]="351.9" [attr.stroke-dashoffset]="351.9 * (1 - fraccion())" transform="rotate(-90 60 60)" />
                </svg>
                <img class="qr" [src]="qrImg()" alt="Código QR" />
              </div>
            </div>
          </div>
        }
      } @else {
        <div class="muted">Cargando sesión…</div>
      }
    </div>
  `,
  styles: [`
    .back { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 14px; }
    .layout { display: grid; grid-template-columns: 340px 1fr; gap: 20px; align-items: start; }
    .ticket { background: #fff; border: 1px solid var(--line); border-radius: 24px; padding: 22px; display: flex; flex-direction: column; gap: 14px; align-items: center; text-align: center; position: sticky; top: 16px; }
    .ring-wrap { position: relative; width: 100%; max-width: 296px; aspect-ratio: 1; }
    .ring { position: absolute; inset: 0; width: 100%; height: 100%; }
    .qr { position: absolute; inset: 9%; width: 82%; height: 82%; border-radius: 6px; image-rendering: pixelated; }
    .count { font-size: 1.05rem; color: var(--muted); } .count strong { font-size: 1.6rem; color: var(--text); font-family: var(--font-head); }
    .count.low strong { color: var(--bad); }
    .idle { padding: 18px 6px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .lock { width: 60px; height: 60px; border-radius: 50%; background: var(--cobalt-soft); color: var(--cobalt); display: grid; place-items: center; }
    .board { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .n { font-family: var(--font-head); font-size: 2.3rem; font-weight: 800; line-height: 1; margin-bottom: 4px; }
    .n.ok { color: var(--ok); } .n.warn { color: var(--warn); } .n.bad { color: var(--bad); }
    .bar { display: flex; height: 10px; background: #e4e8f1; border-radius: 99px; overflow: hidden; }
    .bar i { display: block; transition: width .5s; } .bar .a { background: var(--ok); } .bar .b { background: #f5a524; }
    .tools { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 14px 20px; border-bottom: 1px solid var(--line); }
    .manual { display: flex; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--line); }
    tr.nuevo td { animation: flash 2.2s ease-out; }
    @keyframes flash { 0% { background: #c9f1de; } 100% { background: transparent; } }
    .proj { position: fixed; inset: 0; background: var(--ink); color: #fff; z-index: 80; display: grid; place-items: center; padding: 24px; }
    .close { position: absolute; top: 16px; right: 16px; color: #fff; }
    .proj-in { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, min(78vh, 46vw)); gap: 56px; align-items: center; width: 100%; max-width: 1400px; }
    .proj-text h2 { font-size: clamp(2rem, 4vw, 3.4rem); font-weight: 800; }
    .proj-text p { margin-top: 18px; font-size: 1.25rem; color: #b7c3df; max-width: 28ch; }
    .proj-count { margin-top: 36px; font-size: 1.5rem; color: #b7c3df; } .proj-count strong { font-family: var(--font-head); font-size: 4rem; color: #fff; }
    .proj-time { margin-top: 10px; font-size: 1.2rem; color: #b7c3df; } .proj-time.low { color: #ff8b8f; }
    .ring-wrap.big { max-width: none; background: #fff; border-radius: 28px; padding: 0; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } .ticket { position: static; } .proj-in { grid-template-columns: 1fr; gap: 24px; } .ring-wrap.big { max-width: 70vh; margin: 0 auto; } }
  `]
})
export class SesionLiveComponent implements OnInit {
  private api = inject(Api);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  private id = Number(this.route.snapshot.paramMap.get('id'));
  live = signal<Live | null>(null);
  qrImg = signal('');
  restante = signal(0);
  filtro = signal<Filtro>('TODOS');
  busca = signal('');
  proyector = signal(false);
  nuevos = signal<Set<number>>(new Set());
  codigoManual = '';
  ini = iniciales;
  chips: { v: Filtro; t: string }[] = [
    { v: 'TODOS', t: 'Todos' }, { v: 'PRESENTE', t: 'Presentes' }, { v: 'TARDANZA', t: 'Tardanzas' }, { v: 'PENDIENTE', t: 'Sin registrar' }
  ];

  private ultimoToken = '';
  private qrSeg = 0;
  private recibidoEn = 0;
  private intervalo = 30;
  private registrados: Set<number> | null = null;

  fraccion = computed(() => Math.max(0, Math.min(1, this.restante() / (this.intervalo || 30))));

  filas = computed<Fila[]>(() => {
    const l = this.live();
    if (!l) return [];
    const f = this.filtro();
    const q = this.busca().trim().toLowerCase();
    return l.filas.filter(x => {
      const okFiltro = f === 'TODOS' || (f === 'PENDIENTE' ? x.estado === 'PENDIENTE' || x.estado === 'FALTA' : x.estado === f);
      return okFiltro && (!q || x.nombre.toLowerCase().includes(q) || x.codigo.toLowerCase().includes(q));
    });
  });

  ngOnInit() {
    // Consulta el servidor cada 1.5 s (código QR vigente + lista de asistentes)
    timer(0, 1500).pipe(
      switchMap(() => this.api.live(this.id).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(d => this.recibir(d));

    // Cuenta regresiva suave entre consultas
    interval(200).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.live()?.qr) this.restante.set(Math.max(0, this.qrSeg - (performance.now() - this.recibidoEn) / 1000));
    });
  }

  @HostListener('document:keydown.escape') cerrarProyector() { this.proyector.set(false); }

  private recibir(d: Live) {
    // Resalta a quienes acaban de registrarse
    const actuales = new Set(d.filas.filter(f => f.fechaHora).map(f => f.usuarioId));
    if (this.registrados) {
      const nuevos = [...actuales].filter(id => !this.registrados!.has(id));
      if (nuevos.length) {
        this.nuevos.set(new Set(nuevos));
        setTimeout(() => this.nuevos.set(new Set()), 2300);
      }
    }
    this.registrados = actuales;
    this.live.set(d);

    if (d.qr) {
      this.qrSeg = d.qr.segundosRestantes;
      this.intervalo = d.qr.intervalo;
      this.recibidoEn = performance.now();
      this.restante.set(d.qr.segundosRestantes);
      if (d.qr.token !== this.ultimoToken) {
        this.ultimoToken = d.qr.token;
        const url = `${location.origin}/asistir?s=${d.sesion.id}&t=${d.qr.token}`;
        QRCode.toDataURL(url, { width: 760, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0f1b33', light: '#ffffff' } })
          .then(img => this.qrImg.set(img));
      }
    } else {
      this.ultimoToken = '';
      this.qrImg.set('');
      this.proyector.set(false);
    }
  }

  abrir() { this.api.abrir(this.id).subscribe({ next: () => this.toast.ok('Asistencia abierta: muestra el código'), error: e => this.toast.error(errMsg(e)) }); }

  cerrar() {
    if (!confirm('¿Cerrar la asistencia? Quienes no hayan escaneado quedarán con falta.')) return;
    this.api.cerrar(this.id).subscribe({ next: () => this.toast.ok('Asistencia cerrada'), error: e => this.toast.error(errMsg(e)) });
  }

  marcar(f: Fila) {
    this.api.marcarManual(this.id, f.usuarioId, 'PRESENTE').subscribe({ next: () => this.toast.ok(`${f.nombre} marcado presente`), error: e => this.toast.error(errMsg(e)) });
  }

  marcarPorCodigo() {
    this.api.marcarManualPorCodigo(this.id, this.codigoManual).subscribe({
      next: () => { this.toast.ok('Registro agregado'); this.codigoManual = ''; },
      error: e => this.toast.error(errMsg(e))
    });
  }

  quitar(f: Fila) {
    if (!confirm(`¿Quitar el registro de ${f.nombre}?`)) return;
    this.api.quitarAsistencia(this.id, f.usuarioId).subscribe({ next: () => this.toast.ok('Registro eliminado'), error: e => this.toast.error(errMsg(e)) });
  }

  exportar() {
    this.api.csv(this.id).subscribe({
      next: blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `asistencia-sesion-${this.id}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      },
      error: e => this.toast.error(errMsg(e))
    });
  }

  etiqueta(e: EstadoFila) { return ({ PRESENTE: 'Presente', TARDANZA: 'Tardanza', PENDIENTE: 'Sin registrar', FALTA: 'Falta' } as Record<string, string>)[e]; }
  pct(n: number, total: number) { return total ? (n * 100) / total : 0; }
}
