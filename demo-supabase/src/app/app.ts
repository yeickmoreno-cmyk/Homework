import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { PerfilesService } from './services/perfiles.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected auth = inject(AuthService);
  protected perfiles = inject(PerfilesService);
  private router = inject(Router);

  constructor() {
    effect(() => {
      const s = this.auth.session();
      if (s) this.perfiles.cargarMio(s.user.id);
      else this.perfiles.mio.set(null);
    });
  }

  async salir() {
    await this.auth.salir();
    this.router.navigate(['/login']);
  }
}
