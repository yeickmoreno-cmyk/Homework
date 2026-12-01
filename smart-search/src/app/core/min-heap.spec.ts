import { MinHeap } from './min-heap';

const asc = (a: number, b: number) => a - b;

describe('MinHeap', () => {
  it('mantiene el mínimo en la raíz al hacer push', () => {
    const heap = new MinHeap<number>(asc);
    [42, 13, 19, 3, 33].forEach((n) => heap.push(n));
    expect(heap.peek()).toBe(3);
    expect(heap.size()).toBe(5);
  });

  it('pop devuelve los elementos de menor a mayor', () => {
    const heap = new MinHeap<number>(asc, [50, 30, 20, 15, 10, 8]);
    const out: number[] = [];
    while (heap.size() > 0) out.push(heap.pop()!);
    expect(out).toEqual([8, 10, 15, 20, 30, 50]);
  });

  it('heapify convierte el arreglo de la clase en un min-heap', () => {
    const heap = new MinHeap<number>(asc, [50, 30, 20, 15, 10, 8]);
    expect(heap.toArray()).toEqual([8, 10, 20, 15, 30, 50]);
  });

  it('pop en un heap vacío devuelve undefined', () => {
    expect(new MinHeap<number>(asc).pop()).toBeUndefined();
  });
});
