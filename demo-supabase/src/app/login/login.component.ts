import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = '';
  clave = '';
  error = signal('');
  cargando = signal(false);

  async entrar() {
    this.error.set('');
    this.cargando.set(true);
    const { error } = await this.auth.entrar(this.email.trim(), this.clave);
    this.cargando.set(false);
    if (error) this.error.set(error.message);
    else this.router.navigate(['/tareas']);
  }
}
