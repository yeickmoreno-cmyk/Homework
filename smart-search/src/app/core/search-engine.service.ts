import { Injectable, signal } from '@angular/core';
import { MinHeap } from './min-heap';
import { Category, Product, SearchResult } from './product.model';
import { Trie } from './trie';
import { SEED_PRODUCTS } from './seed-products';

/** Orden del heap: menor popularidad arriba; en empate, el nombre más tardío arriba. */
const byPopularity = (a: Product, b: Product): number =>
  a.popularity - b.popularity || b.name.localeCompare(a.name);

@Injectable({ providedIn: 'root' })
export class SearchEngineService {
  private readonly trie = new Trie();

  /** Cambia con cada inserción para que la UI recalcule los resultados. */
  readonly total = signal(0);

  constructor() {
    SEED_PRODUCTS.forEach((p) => this.trie.insert(p));
    this.total.set(this.trie.size);
  }

  insert(name: string, popularity: number, category: Category): void {
    this.trie.insert({ name: name.trim(), popularity, category });
    this.total.set(this.trie.size);
  }

  /**
   * 1) El Trie encuentra todos los productos con el prefijo.
   * 2) Un Min-Heap de tamaño K se queda con los K más populares:
   *    si entra uno más, sale el menos popular (la raíz).
   * Costo: O(m + n log k), con m = largo del prefijo y n = coincidencias.
   */
  searchTopK(prefix: string, k: number): SearchResult {
    const startedAt = performance.now();
    const heap = new MinHeap<Product>(byPopularity);
    let candidates = 0;

    const visitedNodes = this.trie.collect(prefix, (product) => {
      candidates++;
      heap.push(product);
      if (heap.size() > k) heap.pop();
    });

    // El heap saca de menor a mayor: se invierte para dejar el más popular primero.
    const results: Product[] = [];
    while (heap.size() > 0) results.push(heap.pop()!);
    results.reverse();

    return {
      prefix,
      k,
      results,
      visitedNodes,
      candidates,
      elapsedMs: performance.now() - startedAt,
    };
  }
}
