import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../services/supabase.service';
import { PerfilesService } from '../services/perfiles.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-perfil',
  imports: [FormsModule],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css'
})
export class PerfilComponent implements OnInit {
  private sb = inject(SupabaseService).client;
  protected perfiles = inject(PerfilesService);
  protected auth = inject(AuthService);

  nombre = '';
  url = computed(() => this.perfiles.mio()?.avatar_url ?? '');
  error = signal('');
  ok = signal('');
  subiendo = signal(false);
  guardando = signal(false);

  async ngOnInit() {
    const { data: { user } } = await this.sb.auth.getUser();
    if (!user) return;
    await this.perfiles.cargarMio(user.id);
    this.nombre = this.perfiles.mio()?.nombre ?? '';
  }

  async guardarNombre() {
    const { data: { user } } = await this.sb.auth.getUser();
    if (!user) { this.error.set('Sin sesión'); return; }
    this.error.set(''); this.ok.set('');
    this.guardando.set(true);
    const { error } = await this.perfiles.guardar({ id: user.id, nombre: this.nombre.trim() || null });
    this.guardando.set(false);
    if (error) this.error.set(error.message);
    else this.ok.set('Nombre guardado');
  }

  async subir(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const { data: { user } } = await this.sb.auth.getUser();
    if (!user) { this.error.set('Sin sesión'); return; }

    this.error.set(''); this.ok.set('');
    this.subiendo.set(true);
    const ruta = `${user.id}/${Date.now()}-${file.name}`;
    const { error } = await this.sb.storage.from('avatars').upload(ruta, file, { upsert: true });
    if (error) { this.subiendo.set(false); this.error.set(error.message); return; }

    const publica = this.sb.storage.from('avatars').getPublicUrl(ruta).data.publicUrl;
    const { error: e2 } = await this.perfiles.guardar({ id: user.id, avatar_url: publica });
    this.subiendo.set(false);
    if (e2) { this.error.set(e2.message); return; }
    this.ok.set('Foto actualizada');
  }
}
