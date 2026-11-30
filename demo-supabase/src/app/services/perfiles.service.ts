import { inject, Injectable, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface Perfil {
  id: string;
  nombre: string | null;
  avatar_url: string | null;
}

@Injectable({ providedIn: 'root' })
export class PerfilesService {
  private sb = inject(SupabaseService).client;

  // Perfil del usuario con sesión; lo comparten la barra superior y la página de perfil
  mio = signal<Perfil | null>(null);

  async cargarMio(id: string) {
    const { data } = await this.obtener(id);
    this.mio.set(data ?? { id, nombre: null, avatar_url: null });
  }

  obtener(id: string) {
    return this.sb.from('perfiles').select('*').eq('id', id).maybeSingle();
  }
  listar(ids: string[]) {
    return this.sb.from('perfiles').select('*').in('id', ids);
  }
  // upsert solo actualiza las columnas enviadas (nombre o avatar_url)
  async guardar(datos: Partial<Perfil> & { id: string }) {
    const res = await this.sb.from('perfiles').upsert(datos);
    if (!res.error) {
      this.mio.update(p => ({ nombre: null, avatar_url: null, ...p, ...datos }));
    }
    return res;
  }
}
