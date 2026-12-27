import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';
import { IconComponent } from './shared/icon.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, IconComponent],
  template: `
    <router-outlet />
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.err]="t.tipo === 'error'">
          <app-icon [name]="t.tipo === 'ok' ? 'check-circle' : 'alert'" /> {{ t.texto }}
        </div>
      }
    </div>
  `,
  styles: [`
    .toasts { position: fixed; right: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 100; max-width: calc(100vw - 32px); }
    .toast { display: flex; align-items: center; gap: 10px; background: var(--ink); color: #fff; padding: 12px 16px; border-radius: 12px; font-weight: 500; box-shadow: 0 10px 30px rgba(15,27,51,.25); animation: in .2s; }
    .toast.err { background: var(--bad); }
    @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  `]
})
export class AppComponent {
  toast = inject(ToastService);
}
