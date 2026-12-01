import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Gif, GiphyService } from './core/giphy.service';

@Component({
  selector: 'app-root',
  imports: [DecimalPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly giphy = inject(GiphyService);

  protected readonly query = signal('');
  protected readonly gifs = signal<Gif[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly searched = signal('');
  protected readonly toast = signal<string | null>(null);

  protected readonly hasMore = computed(() => this.gifs().length < this.total());
  protected readonly isEmpty = computed(
    () => !!this.searched() && !this.loading() && !this.error() && this.gifs().length === 0
  );

  private debounce?: ReturnType<typeof setTimeout>;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private controller?: AbortController;

  onInput(value: string) {
    this.query.set(value);
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.search(), 400);
  }

  onSubmit(event: Event) {
    event.preventDefault();
    clearTimeout(this.debounce);
    this.search();
  }

  clear(input: HTMLInputElement) {
    input.value = '';
    this.onInput('');
    input.focus();
  }

  async search() {
    const q = this.query().trim();
    this.controller?.abort(); // cancela la búsqueda anterior

    if (!q) {
      this.gifs.set([]);
      this.total.set(0);
      this.searched.set('');
      this.error.set(null);
      this.loading.set(false);
      return;
    }

    await this.load(q, 0, true);
  }

  async loadMore() {
    if (this.loading() || !this.hasMore()) return;
    await this.load(this.searched(), this.gifs().length, false);
  }

  private async load(q: string, offset: number, replace: boolean) {
    this.controller?.abort();
    const controller = (this.controller = new AbortController());
    this.loading.set(true);
    this.error.set(null);

    try {
      const page = await this.giphy.search(q, offset, controller.signal);
      this.searched.set(q);
      this.total.set(page.total);
      this.gifs.update((prev) => {
        if (replace) return page.gifs;
        const seen = new Set(prev.map((g) => g.id));
        return [...prev, ...page.gifs.filter((g) => !seen.has(g.id))];
      });
    } catch (e: any) {
      if (e?.name === 'AbortError') return; // cancelación voluntaria, no es error
      this.error.set(
        e instanceof TypeError ? 'No hay conexión. Revisa tu internet e intenta de nuevo.' : e.message
      );
    } finally {
      if (this.controller === controller) this.loading.set(false);
    }
  }

  async copy(gif: Gif) {
    try {
      await navigator.clipboard.writeText(gif.url);
      this.showToast('Enlace copiado');
    } catch {
      this.showToast('No se pudo copiar el enlace');
    }
  }

  private showToast(msg: string) {
    this.toast.set(msg);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 1800);
  }
}
