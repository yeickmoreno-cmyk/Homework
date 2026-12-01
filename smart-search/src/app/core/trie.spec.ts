import { Trie } from './trie';
import { Product } from './product.model';

const p = (name: string, popularity: number): Product => ({ name, popularity, category: 'Laptop' });

describe('Trie', () => {
  it('encuentra palabras exactas y prefijos', () => {
    const trie = new Trie();
    trie.insert(p('air max', 90));
    expect(trie.search('air max')).toBe(true);
    expect(trie.search('air')).toBe(false);
    expect(trie.startsWith('air')).toBe(true);
    expect(trie.startsWith('adi')).toBe(false);
  });

  it('collect devuelve solo productos con el prefijo (sin distinguir mayúsculas)', () => {
    const trie = new Trie();
    [p('Air Max', 90), p('Air Force', 95), p('Adidas Boost', 80)].forEach((x) => trie.insert(x));
    const found: string[] = [];
    trie.collect('AIR', (x) => found.push(x.name));
    expect(found.sort()).toEqual(['Air Force', 'Air Max']);
  });

  it('insertar el mismo nombre actualiza y no duplica', () => {
    const trie = new Trie();
    trie.insert(p('air max', 90));
    trie.insert(p('air max', 99));
    expect(trie.size).toBe(1);
  });
});
