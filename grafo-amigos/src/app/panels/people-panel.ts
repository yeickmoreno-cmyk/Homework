import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GraphService, MIN_PERSON_CONNECTIONS } from '../services/graph.service';
import { CITY_COLORS } from '../graph/graph-canvas';
import { CityNode, PersonNode } from '../models/graph.model';

@Component({
  selector: 'app-people-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel">
      <header class="panel-head">
        <h2>Ciudades y personas</h2>
        <p class="muted">Selecciona una ciudad para ver quién vive en ella</p>
      </header>

      <div class="body">
        <div class="chips" role="tablist">
          @for (c of g.cities(); track c.id) {
            <button class="chip" role="tab" [class.on]="activeCity()?.id === c.id"
                    [style.--tint]="color(c.id)" (click)="g.select(c.id)">
              <span class="swatch"></span>{{ c.name }}
            </button>
          }
        </div>

        @if (activeCity(); as city) {
          <div class="section-head">
            <div>
              <h3>Viven en {{ city.name }}</h3>
              <p class="muted">{{ people().length }} personas ·
                <span class="ok">
                  {{ g.degree(city.id) }} conexiones
                </span>
              </p>
            </div>
            <button class="btn small" (click)="print(city.id)" title="Imprime la lista en la consola del navegador">
              Imprimir
            </button>
          </div>

          <ul class="list">
            @for (p of people(); track p.id) {
              <li>
                <button class="row" [class.on]="g.selectedId() === p.id" (click)="g.select(p.id)">
                  <span class="avatar" [style.background]="color(city.id)">{{ p.name.charAt(0) }}</span>
                  <span class="info">
                    <strong>{{ p.name }}</strong>
                    <small>{{ p.age }} años</small>
                  </span>
                  <span class="badge" [class.ok]="g.degree(p.id) >= minPerson" [class.bad]="g.degree(p.id) < minPerson">
                    {{ g.degree(p.id) }} conex.
                  </span>
                </button>
              </li>
            }
          </ul>
        }

        @if (selectedPerson(); as p) {
          <div class="card">
            <h3>{{ p.name }}</h3>
            <p class="muted">{{ p.age }} años · vive en <strong>{{ g.cityOf(p).name }}</strong></p>
            <p class="muted">Amigos ({{ g.friendsOf(p.id).length }}):</p>
            <div class="tags">
              @for (f of g.friendsOf(p.id); track f.id) {
                <button class="tag" (click)="g.select(f.id)">{{ f.name }}</button>
              }
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class PeoplePanel {
  protected readonly g = inject(GraphService);
  protected readonly minPerson = MIN_PERSON_CONNECTIONS;

  protected readonly selectedPerson = computed<PersonNode | null>(() => {
    const id = this.g.selectedId();
    return this.g.people().find((p) => p.id === id) ?? null;
  });

  /** Ciudad mostrada: la seleccionada, la de la persona seleccionada, o la primera */
  protected readonly activeCity = computed<CityNode | undefined>(() => {
    const id = this.g.selectedId();
    const cities = this.g.cities();
    const person = this.g.people().find((p) => p.id === id);
    return cities.find((c) => c.id === id) ?? cities.find((c) => c.id === person?.cityId) ?? cities[0];
  });

  protected readonly people = computed(() => {
    const c = this.activeCity();
    return c ? this.g.peopleOf(c.id) : [];
  });

  protected color(cityId: string): string {
    const i = this.g.cities().findIndex((c) => c.id === cityId);
    return CITY_COLORS[Math.max(i, 0) % CITY_COLORS.length];
  }

  protected print(cityId: string): void {
    this.g.printPeopleOfCity(cityId);
  }
}
