import { TestBed } from '@angular/core/testing';
import { SearchEngineService } from './search-engine.service';

describe('SearchEngineService.searchTopK', () => {
  let service: SearchEngineService;

  beforeEach(() => {
    service = TestBed.inject(SearchEngineService);
  });

  it('devuelve los K más populares ordenados de mayor a menor', () => {
    const { results } = service.searchTopK('iphone', 2);
    expect(results.map((r) => r.name)).toEqual(['iPhone 15 Pro Max', 'iPhone 15 Pro']);
  });

  it('sin prefijo devuelve el Top K de todo el catálogo', () => {
    const { results } = service.searchTopK('', 1);
    expect(results[0].name).toBe('iPhone 15 Pro Max');
  });

  it('prefijo inexistente devuelve lista vacía', () => {
    expect(service.searchTopK('zzz', 5).results).toEqual([]);
  });

  it('un producto nuevo entra al ranking', () => {
    service.insert('iPhone 16', 99, 'Celular');
    expect(service.searchTopK('iphone', 1).results[0].name).toBe('iPhone 16');
  });
});
