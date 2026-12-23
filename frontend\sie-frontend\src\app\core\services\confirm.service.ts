import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly _state = signal<ConfirmState | null>(null);
  readonly state = this._state.asReadonly();

  confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      if (this._state()) {
        this._state()?.resolve(false);
      }

      this._state.set({ ...options, resolve });
    });
  }

  resolve(value: boolean): void {
    const state = this._state();
    if (!state) {
      return;
    }

    this._state.set(null);
    state.resolve(value);
  }
}