import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GraphService, MIN_PERSON_CONNECTIONS, Result } from '../services/graph.service';

type Tab = 'person' | 'friendship' | 'city';

@Component({
  selector: 'app-register-panel',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel">
      <header class="panel-head">
        <h2>Nueva conexión</h2>
        <p class="muted">Registra personas, amistades o ciudades</p>
      </header>

      <div class="body">
        <div class="tabs" role="tablist">
          <button role="tab" [class.on]="tab() === 'person'" (click)="setTab('person')">Persona</button>
          <button role="tab" [class.on]="tab() === 'friendship'" (click)="setTab('friendship')">Amistad</button>
          <button role="tab" [class.on]="tab() === 'city'" (click)="setTab('city')">Ciudad</button>
        </div>

        @switch (tab()) {
          @case ('person') {
            <label class="field">Nombre
              <input type="text" [ngModel]="name()" (ngModelChange)="name.set($event)" placeholder="Ej. Carolina" />
            </label>
            <label class="field">Edad
              <input type="number" min="0" max="120" [ngModel]="age()" (ngModelChange)="age.set($event)" placeholder="Ej. 28" />
            </label>
            <label class="field">Ciudad donde vive
              <select [ngModel]="cityId()" (ngModelChange)="cityId.set($event)">
                <option value="" disabled>Selecciona…</option>
                @for (c of g.cities(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
              </select>
            </label>
            <div class="field">
              <span>Amigos <small class="muted">(mínimo {{ minFriends }}, la ciudad cuenta como 1 conexión)</small></span>
              <div class="tags selectable">
                @for (p of g.people(); track p.id) {
                  <button type="button" class="tag" [class.on]="friendIds().includes(p.id)" (click)="toggleFriend(p.id)">{{ p.name }}</button>
                }
              </div>
              <small class="muted">Conexiones totales: {{ totalConnections() }} / {{ minPerson }}</small>
            </div>
            <button class="btn primary" (click)="savePerson()">Agregar persona</button>
          }

          @case ('friendship') {
            <label class="field">Persona A
              <select [ngModel]="a()" (ngModelChange)="a.set($event)">
                <option value="" disabled>Selecciona…</option>
                @for (p of g.people(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
              </select>
            </label>
            <label class="field">Persona B
              <select [ngModel]="b()" (ngModelChange)="b.set($event)">
                <option value="" disabled>Selecciona…</option>
                @for (p of g.people(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
              </select>
            </label>
            <button class="btn primary" (click)="saveFriendship()">Conectar amigos</button>
          }

          @case ('city') {
            <label class="field">Nombre de la ciudad
              <input type="text" [ngModel]="cityName()" (ngModelChange)="cityName.set($event)" placeholder="Ej. Barranquilla" />
            </label>
            <div class="field">
              <span>Personas que viven allí <small class="muted">(opcional, nadie está obligado a mudarse)</small></span>
              <div class="tags selectable">
                @for (p of g.people(); track p.id) {
                  <button type="button" class="tag" [class.on]="movers().includes(p.id)" (click)="toggleMover(p.id)">{{ p.name }}</button>
                }
              </div>
            </div>
            <button class="btn primary" (click)="saveCity()">Crear ciudad</button>
          }
        }

        @if (result(); as r) {
          <p class="toast" [class.ok]="r.ok" [class.bad]="!r.ok" role="status">{{ r.message }}</p>
        }
      </div>
    </section>
  `,
})
export class RegisterPanel {
  protected readonly g = inject(GraphService);
  protected readonly minFriends = MIN_PERSON_CONNECTIONS - 1;
  protected readonly minPerson = MIN_PERSON_CONNECTIONS;

  protected readonly tab = signal<Tab>('person');
  protected readonly result = signal<Result | null>(null);

  // Persona
  protected readonly name = signal('');
  protected readonly age = signal<number | null>(null);
  protected readonly cityId = signal('');
  protected readonly friendIds = signal<string[]>([]);
  protected readonly totalConnections = computed(() => this.friendIds().length + (this.cityId() ? 1 : 0));

  // Amistad
  protected readonly a = signal('');
  protected readonly b = signal('');

  // Ciudad
  protected readonly cityName = signal('');
  protected readonly movers = signal<string[]>([]);

  protected setTab(t: Tab): void {
    this.tab.set(t);
    this.result.set(null);
  }

  protected toggleFriend(id: string): void {
    this.friendIds.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  protected toggleMover(id: string): void {
    this.movers.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  protected savePerson(): void {
    const r = this.g.addPerson(this.name(), Number(this.age()), this.cityId(), this.friendIds());
    this.result.set(r);
    if (r.ok) {
      this.name.set(''); this.age.set(null); this.cityId.set(''); this.friendIds.set([]);
    }
  }

  protected saveFriendship(): void {
    const r = this.g.addFriendship(this.a(), this.b());
    this.result.set(r);
    if (r.ok) { this.a.set(''); this.b.set(''); }
  }

  protected saveCity(): void {
    const r = this.g.addCity(this.cityName(), this.movers());
    this.result.set(r);
    if (r.ok) { this.cityName.set(''); this.movers.set([]); }
  }
}
