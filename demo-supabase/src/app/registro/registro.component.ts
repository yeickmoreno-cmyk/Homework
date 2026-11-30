import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.component.html'
})
export class RegistroComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = '';
  clave = '';
  confirmar = '';
  error = signal('');
  ok = signal('');
  cargando = signal(false);

  async registrar() {
    this.error.set('');
    this.ok.set('');
    if (this.clave.length < 6) { this.error.set('La contraseña debe tener al menos 6 caracteres'); return; }
    if (this.clave !== this.confirmar) { this.error.set('Las contraseñas no coinciden'); return; }

    this.cargando.set(true);
    const { data, error } = await this.auth.registrar(this.email.trim(), this.clave);
    this.cargando.set(false);

    if (error) this.error.set(error.message);
    else if (data.session) this.router.navigate(['/tareas']);
    else this.ok.set('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.');
  }
}
