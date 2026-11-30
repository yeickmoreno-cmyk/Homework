import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RealtimeChannel } from '@supabase/supabase-js';
import { TareasService } from '../services/tareas.service';
import { SupabaseService } from '../services/supabase.service';
import { AuthService } from '../services/auth.service';
import { Perfil, PerfilesService } from '../services/perfiles.service';

interface Tarea {
  id: number;
  titulo: string;
  completada: boolean;
  user_id: string;
  created_at: string;
}

@Component({
  selector: 'app-tareas',
  imports: [FormsModule],
  templateUrl: './tareas.component.html',
  styleUrl: './tareas.component.css'
})
export class TareasComponent implements OnInit, OnDestroy {
  private srv = inject(TareasService);
  private perfilesSrv = inject(PerfilesService);
  private auth = inject(AuthService);
  private sb = inject(SupabaseService).client;
  private canal?: RealtimeChannel;
  private temporizador?: ReturnType<typeof setTimeout>;

  tareas = signal<Tarea[]>([]);
  perfiles = signal<Record<string, Perfil>>({});
  nueva = '';
  error = signal('');
  aviso = signal('');

  async ngOnInit() {
    await this.cargar();
    this.canal = this.srv.escuchar(() => this.cargar());
  }

  async cargar() {
    const { data, error } = await this.srv.listar();
    this.error.set(error?.message ?? '');
    const lista = (data as Tarea[]) ?? [];
    this.tareas.set(lista);

    const ids = [...new Set(lista.map(t => t.user_id).filter(Boolean))];
    if (!ids.length) { this.perfiles.set({}); return; }
    const { data: ps } = await this.perfilesSrv.listar(ids);
    this.perfiles.set(Object.fromEntries(((ps as Perfil[]) ?? []).map(p => [p.id, p])));
  }

  esMia(t: Tarea) {
    return t.user_id === this.auth.session()?.user.id;
  }
  nombreDe(t: Tarea) {
    return this.perfiles()[t.user_id]?.nombre || 'Usuario sin nombre';
  }
  avatarDe(t: Tarea) {
    return this.perfiles()[t.user_id]?.avatar_url || '';
  }
  inicial(t: Tarea) {
    return this.nombreDe(t).charAt(0).toUpperCase();
  }

  async agregar() {
    if (!this.nueva.trim()) return;
    const { error } = await this.srv.crear(this.nueva.trim());
    if (error) this.error.set(error.message);
    this.nueva = '';
  }

  async completar(t: Tarea, e: Event) {
    const caja = e.target as HTMLInputElement;
    if (!this.esMia(t)) {
      caja.checked = t.completada;
      this.avisar(`Esta tarea es de ${this.nombreDe(t)}. Solo su creador puede modificarla.`);
      return;
    }
    const { data, error } = await this.srv.completar(t.id, !t.completada);
    if (error) this.error.set(error.message);
    else if (!data?.length) this.avisar('No se pudo actualizar la tarea.');
    await this.cargar();
  }

  async borrar(t: Tarea) {
    if (!this.esMia(t)) {
      this.avisar(`No puedes eliminar esta tarea: fue creada por ${this.nombreDe(t)}.`);
      return;
    }
    const { data, error } = await this.srv.borrar(t.id);
    if (error) this.error.set(error.message);
    else if (!data?.length) this.avisar('No se pudo eliminar la tarea.');
    await this.cargar();
  }

  avisar(texto: string) {
    clearTimeout(this.temporizador);
    this.aviso.set(texto);
    this.temporizador = setTimeout(() => this.aviso.set(''), 6000);
  }
  cerrarAviso() {
    clearTimeout(this.temporizador);
    this.aviso.set('');
  }

  ngOnDestroy() {
    clearTimeout(this.temporizador);
    if (this.canal) this.sb.removeChannel(this.canal);
  }
}
