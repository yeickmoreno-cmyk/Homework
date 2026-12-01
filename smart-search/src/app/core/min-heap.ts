/**
 * Min-Heap genérico guardado en un arreglo (árbol binario completo).
 *   hijo izquierdo  = 2i + 1
 *   hijo derecho    = 2i + 2
 *   padre           = floor((i - 1) / 2)
 *
 * Métodos de la clase 12: push, pop, peek, heapify, percolateUp,
 * percolateDown, swap, size y toArray.
 */
export class MinHeap<T> {
  private heap: T[] = [];

  /** `compare(a, b) < 0` significa que `a` debe quedar más arriba que `b`. */
  constructor(
    private readonly compare: (a: T, b: T) => number,
    initial: T[] = [],
  ) {
    if (initial.length > 0) {
      this.heap = [...initial];
      this.heapify();
    }
  }

  /** Inserta un elemento y lo sube hasta su lugar. O(log n) */
  push(value: T): void {
    this.heap.push(value);
    this.percolateUp();
  }

  /** Quita y devuelve el mínimo. O(log n) */
  pop(): T | undefined {
    if (this.heap.length === 0) return undefined;

    const n = this.heap.length;
    this.swap(0, n - 1);
    const min = this.heap.pop();
    this.percolateDown(0);

    return min;
  }

  /** Devuelve el mínimo sin quitarlo. O(1) */
  peek(): T | undefined {
    return this.heap[0];
  }

  /** Convierte un arreglo desordenado en heap. O(n) */
  heapify(): void {
    const start = Math.floor((this.heap.length - 2) / 2);
    for (let i = start; i >= 0; i--) {
      this.percolateDown(i);
    }
  }

  /** Baja un nodo hasta que cumpla la propiedad de heap (después de pop o heapify). */
  percolateDown(index: number): void {
    let curr = index;

    while (2 * curr + 1 < this.heap.length) {
      const left = 2 * curr + 1;
      const right = 2 * curr + 2;

      const minChild =
        right < this.heap.length && this.compare(this.heap[right], this.heap[left]) < 0
          ? right
          : left;

      if (this.compare(this.heap[minChild], this.heap[curr]) < 0) {
        this.swap(curr, minChild);
        curr = minChild;
      } else {
        break;
      }
    }
  }

  /** Sube el último elemento insertado hasta su lugar. */
  percolateUp(): void {
    let curr = this.heap.length - 1;

    while (curr > 0) {
      const parent = Math.floor((curr - 1) / 2);

      if (this.compare(this.heap[curr], this.heap[parent]) < 0) {
        this.swap(curr, parent);
        curr = parent;
      } else {
        break;
      }
    }
  }

  swap(i: number, j: number): void {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  size(): number {
    return this.heap.length;
  }

  toArray(): T[] {
    return [...this.heap];
  }
}
