import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../core/toast.service';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-escanear',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="page narrow">
      <div class="page-head"><div><h1>Escanear QR</h1><p class="sub">Apunta la cámara al código que muestra tu docente.</p></div></div>

      <div class="card visor">
        <div id="lector"></div>
        @if (cargando()) { <div class="ph">Iniciando cámara…</div> }
        @if (fallo()) {
          <div class="ph fail">
            <app-icon name="alert" [size]="28" />
            <strong>No se pudo usar la cámara</strong>
            <p>{{ fallo() }}</p>
            <button class="btn btn-primary" (click)="iniciar()">Reintentar</button>
          </div>
        }
      </div>

      <div class="card card-pad tip">
        <h3>También puedes usar la cámara de tu celular</h3>
        <p class="muted">Abre la app de cámara, apunta al QR y toca el enlace. Si no has iniciado sesión, el sistema te pedirá tus datos y registrará tu asistencia automáticamente.</p>
      </div>
    </div>
  `,
  styles: [`
    .narrow { max-width: 560px; }
    .visor { position: relative; overflow: hidden; min-height: 320px; background: var(--ink); border-radius: 22px; }
    #lector { width: 100%; }
    .ph { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #c9d3ea; text-align: center; padding: 24px; }
    .ph.fail { background: var(--ink); } .ph p { max-width: 36ch; font-size: .9rem; color: #9fb0d2; }
    .tip { margin-top: 16px; display: flex; flex-direction: column; gap: 6px; }
  `]
})
export class EscanearComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private toast = inject(ToastService);
  cargando = signal(true);
  fallo = signal('');
  private scanner: any = null;
  private activo = false;

  ngOnInit() { setTimeout(() => this.iniciar(), 0); }

  async iniciar() {
    this.fallo.set('');
    this.cargando.set(true);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await this.detener();
      this.scanner = new Html5Qrcode('lector');
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (texto: string) => this.leido(texto),
        () => {}
      );
      this.activo = true;
      this.cargando.set(false);
    } catch (e) {
      this.cargando.set(false);
      this.fallo.set(location.protocol === 'http:' && location.hostname !== 'localhost'
        ? 'Los navegadores solo permiten la cámara en HTTPS o en localhost. Escanea el QR con la app de cámara de tu celular.'
        : 'Da permiso de cámara al navegador e inténtalo otra vez.');
    }
  }

  private async leido(texto: string) {
    try {
      const url = new URL(texto);
      const s = url.searchParams.get('s');
      const t = url.searchParams.get('t');
      if (!s || !t) throw new Error();
      await this.detener();
      this.router.navigate(['/asistir'], { queryParams: { s, t } });
    } catch {
      this.toast.error('Ese QR no es de asistencia');
    }
  }

  private async detener() {
    if (this.scanner && this.activo) {
      try { await this.scanner.stop(); this.scanner.clear(); } catch { /* ya detenido */ }
    }
    this.activo = false;
  }

  ngOnDestroy() { this.detener(); }
}
