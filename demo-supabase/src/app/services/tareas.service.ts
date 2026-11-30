import { inject, Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class TareasService {
  private sb = inject(SupabaseService).client;

  listar() {
    return this.sb.from('tareas').select('*').order('created_at', { ascending: false });
  }
  crear(titulo: string) {
    return this.sb.from('tareas').insert({ titulo });
  }
  // .select() devuelve las filas afectadas: si llega vacío, RLS bloqueó la operación
  completar(id: number, valor: boolean) {
    return this.sb.from('tareas').update({ completada: valor }).eq('id', id).select();
  }
  borrar(id: number) {
    return this.sb.from('tareas').delete().eq('id', id).select();
  }

  escuchar(alCambiar: () => void) {
    return this.sb
      .channel('tareas-ng')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tareas' }, alCambiar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'perfiles' }, alCambiar)
      .subscribe();
  }
}
