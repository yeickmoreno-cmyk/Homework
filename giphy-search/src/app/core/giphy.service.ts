import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Gif {
  id: string;
  title: string;
  url: string; // página del GIF en giphy.com
  src: string; // archivo animado
  width: number;
  height: number;
}

export interface GifPage {
  gifs: Gif[];
  total: number;
  offset: number;
  count: number;
}

export const PAGE_SIZE = 24;

@Injectable({ providedIn: 'root' })
export class GiphyService {
  /** Search API de Giphy usando fetch. */
  async search(query: string, offset = 0, signal?: AbortSignal): Promise<GifPage> {
    const params = new URLSearchParams({
      api_key: environment.giphyApiKey,
      q: query,
      limit: String(PAGE_SIZE),
      offset: String(offset),
      rating: 'g',
      lang: 'en',
    });

    const res = await fetch(`${environment.giphyBaseUrl}/gifs/search?${params}`, { signal });

    // fetch no lanza error con 4xx/5xx: hay que revisar res.ok
    if (!res.ok) {
      throw new Error(
        res.status === 429
          ? 'Alcanzaste el límite de peticiones de Giphy. Intenta de nuevo en un rato.'
          : res.status === 401 || res.status === 403
            ? 'La API key de Giphy no es válida.'
            : `Giphy respondió con el error ${res.status}.`
      );
    }

    const json = await res.json();
    return {
      gifs: json.data.map((g: any): Gif => {
        const img = g.images.fixed_width;
        return {
          id: g.id,
          title: g.title || 'GIF',
          url: g.url,
          src: img.url,
          width: Number(img.width),
          height: Number(img.height),
        };
      }),
      total: json.pagination.total_count,
      offset: json.pagination.offset,
      count: json.pagination.count,
    };
  }
}
