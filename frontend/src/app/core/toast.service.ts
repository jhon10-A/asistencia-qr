import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; tipo: 'ok' | 'error'; texto: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private n = 0;

  ok(texto: string) { this.mostrar('ok', texto); }
  error(texto: string) { this.mostrar('error', texto); }

  private mostrar(tipo: 'ok' | 'error', texto: string) {
    const id = ++this.n;
    this.toasts.update(t => [...t, { id, tipo, texto }]);
    setTimeout(() => this.toasts.update(t => t.filter(x => x.id !== id)), tipo === 'error' ? 5000 : 3000);
  }
}
