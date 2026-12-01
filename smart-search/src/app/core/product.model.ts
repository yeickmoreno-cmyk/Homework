export type Category = 'Laptop' | 'Celular';

export interface Product {
  name: string;
  popularity: number;
  category: Category;
}

export interface SearchResult {
  prefix: string;
  k: number;
  results: Product[];
  /** Nodos del Trie recorridos (camino del prefijo + subárbol) */
  visitedNodes: number;
  /** Productos que coinciden con el prefijo antes de aplicar el Top K */
  candidates: number;
  /** Tiempo de búsqueda en milisegundos */
  elapsedMs: number;
}
