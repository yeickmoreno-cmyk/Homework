import { Product } from './product.model';

/** Nodo del Trie: la información está en el camino, cada arista es una letra. */
export class TrieNode {
  children = new Map<string, TrieNode>();
  isEndOfWord = false;
  /** Solo los nodos que terminan una palabra guardan su producto. */
  product: Product | null = null;

  constructor(public value: string | null) {}
}

const normalize = (text: string): string => text.trim().toLowerCase();

export class Trie {
  /** La raíz no representa ningún carácter. */
  readonly root = new TrieNode(null);
  private count = 0;

  get size(): number {
    return this.count;
  }

  /** Inserta un producto letra por letra. Si ya existe, actualiza su popularidad. */
  insert(product: Product): void {
    let current = this.root;

    for (const character of normalize(product.name)) {
      let next = current.children.get(character);
      if (next === undefined) {
        next = new TrieNode(character);
        current.children.set(character, next);
      }
      current = next;
    }

    if (!current.isEndOfWord) this.count++;
    current.isEndOfWord = true;
    current.product = product;
  }

  /** Búsqueda exacta (igual que en la clase). */
  search(word: string): boolean {
    const node = this.findNode(word);
    return node !== null && node.isEndOfWord;
  }

  startsWith(prefix: string): boolean {
    return this.findNode(prefix) !== null;
  }

  /**
   * Recorre el subárbol del prefijo y entrega cada producto encontrado a `visit`.
   * Devuelve cuántos nodos se visitaron.
   */
  collect(prefix: string, visit: (product: Product) => void): number {
    const start = this.findNode(prefix);
    const walked = normalize(prefix).length;
    if (start === null) return walked;

    let visited = walked;
    const stack: TrieNode[] = [start];

    while (stack.length > 0) {
      const node = stack.pop()!;
      visited++;
      if (node.isEndOfWord && node.product) visit(node.product);
      for (const child of node.children.values()) stack.push(child);
    }

    return visited;
  }

  private findNode(text: string): TrieNode | null {
    let current = this.root;

    for (const character of normalize(text)) {
      const next = current.children.get(character);
      if (next === undefined) return null;
      current = next;
    }

    return current;
  }
}
