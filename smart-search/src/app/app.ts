import { Component, computed, inject, signal } from '@angular/core';
import { SearchEngineService } from './core/search-engine.service';
import { Category } from './core/product.model';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly engine = inject(SearchEngineService);

  protected readonly kOptions = [1, 3, 5, 10];

  protected readonly query = signal('');
  protected readonly k = signal(5);
  protected readonly total = this.engine.total;

  protected readonly result = computed(() => {
    this.engine.total(); // se recalcula cuando se agrega un producto
    return this.engine.searchTopK(this.query(), this.k());
  });

  // Formulario "Agregar producto"
  protected readonly newName = signal('');
  protected readonly newPopularity = signal(80);
  protected readonly newCategory = signal<Category>('Laptop');
  protected readonly lastAdded = signal('');

  protected readonly canAdd = computed(
    () => this.newName().trim().length > 1 && this.newPopularity() >= 0 && this.newPopularity() <= 100,
  );

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected setK(value: number): void {
    this.k.set(value);
  }

  protected pick(name: string): void {
    this.query.set(name);
  }

  protected onNewName(event: Event): void {
    this.newName.set((event.target as HTMLInputElement).value);
  }

  protected onNewPopularity(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.newPopularity.set(Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)));
  }

  protected onNewCategory(event: Event): void {
    this.newCategory.set((event.target as HTMLSelectElement).value as Category);
  }

  protected add(): void {
    if (!this.canAdd()) return;
    const name = this.newName().trim();
    this.engine.insert(name, this.newPopularity(), this.newCategory());
    this.lastAdded.set(name);
    this.newName.set('');
  }

  protected matched(name: string): string {
    return name.slice(0, this.query().trim().length);
  }

  protected rest(name: string): string {
    return name.slice(this.query().trim().length);
  }
}
