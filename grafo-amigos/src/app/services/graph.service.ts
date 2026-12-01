import { Injectable, computed, signal } from '@angular/core';
import { CityNode, Graph, GraphNode, PersonNode } from '../models/graph.model';

/** Una ciudad puede existir sin conexiones (nodo aislado). Nadie está obligado a mudarse */
export const MIN_CITY_CONNECTIONS = 0;
/** Una persona debe tener mínimo 3 conexiones contando su ciudad (1 ciudad + 2 amigos) */
export const MIN_PERSON_CONNECTIONS = 3;

export interface Result {
  ok: boolean;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class GraphService {
  private readonly graph = new Graph();
  private counter = 0;
  /** Se incrementa en cada cambio para que las señales derivadas se recalculen */
  private readonly version = signal(0);

  readonly selectedId = signal<string | null>(null);

  readonly nodes = computed<GraphNode[]>(() => (this.version(), [...this.graph.nodes]));
  readonly links = computed(() => (this.version(), this.graph.getLinks()));
  readonly cities = computed(() => this.nodes().filter((n): n is CityNode => n.type === 'city'));
  readonly people = computed(() => this.nodes().filter((n): n is PersonNode => n.type === 'person'));

  constructor() {
    this.seed();
    this.graph.printGraph();
  }

  // ---------- Consultas ----------
  degree(id: string): number {
    this.version();
    return this.graph.degree(id);
  }

  peopleOf(cityId: string): PersonNode[] {
    this.version();
    return this.graph.getPeopleByCity(cityId);
  }

  friendsOf(personId: string): PersonNode[] {
    this.version();
    return this.graph.adjList[personId]
      .map((id) => this.graph.searchNode(id))
      .filter((n): n is PersonNode => n?.type === 'person');
  }

  cityOf(person: PersonNode): CityNode {
    return this.graph.searchNode(person.cityId) as CityNode;
  }

  nameOf(id: string): string {
    return this.graph.searchNode(id)?.name ?? '';
  }

  /** Imprime en consola (y devuelve) la lista de personas de una ciudad */
  printPeopleOfCity(cityId: string): PersonNode[] {
    const city = this.graph.searchNode(cityId);
    const list = this.graph.getPeopleByCity(cityId);
    console.log(`Personas que viven en ${city?.name}:`);
    console.table(list.map((p) => ({ Nombre: p.name, Edad: p.age })));
    return list;
  }

  // ---------- Registro ----------
  addPerson(name: string, age: number, cityId: string, friendIds: string[]): Result {
    name = name.trim();
    if (!name) return fail('La persona necesita un nombre.');
    if (!Number.isFinite(age) || age < 0 || age > 120) return fail('Ingresa una edad válida (0-120).');
    if (!this.graph.searchNode(cityId)) return fail('Selecciona una ciudad.');
    const friends = [...new Set(friendIds)].filter((f) => this.graph.searchNode(f)?.type === 'person');
    if (friends.length < MIN_PERSON_CONNECTIONS - 1) {
      return fail(`Cada persona necesita mínimo ${MIN_PERSON_CONNECTIONS} conexiones: su ciudad + al menos ${MIN_PERSON_CONNECTIONS - 1} amigos.`);
    }
    if (this.people().some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return fail(`Ya existe una persona llamada ${name}.`);
    }
    const person: PersonNode = { id: this.newId('p'), type: 'person', name, age, cityId };
    this.graph.addNode(person);
    this.graph.addEdge(person.id, cityId);
    friends.forEach((f) => this.graph.addEdge(person.id, f));
    this.touch(person.id);
    return ok(`${name} se unió a la red.`);
  }

  addFriendship(aId: string, bId: string): Result {
    if (!aId || !bId) return fail('Selecciona a las dos personas.');
    if (aId === bId) return fail('Una persona no puede ser amiga de sí misma.');
    if (!this.graph.addEdge(aId, bId)) return fail('Esa amistad ya existe.');
    this.touch(aId);
    return ok(`${this.nameOf(aId)} y ${this.nameOf(bId)} ahora son amigos.`);
  }

  addCity(name: string, personIds: string[]): Result {
    name = name.trim();
    if (!name) return fail('La ciudad necesita un nombre.');
    if (this.cities().some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      return fail(`La ciudad ${name} ya existe.`);
    }
    // Mudarse es opcional: la ciudad puede crearse sin habitantes (nodo sin conexiones).
    const movers = [...new Set(personIds)].filter((id) => this.graph.searchNode(id)?.type === 'person');
    const city: CityNode = { id: this.newId('c'), type: 'city', name };
    this.graph.addNode(city);
    for (const id of movers) {
      const p = this.graph.searchNode(id) as PersonNode;
      this.graph.removeEdge(p.id, p.cityId);
      p.cityId = city.id;
      this.graph.addEdge(p.id, city.id);
    }
    this.touch(city.id);
    return ok(
      movers.length === 0
        ? `${name} fue creada sin conexiones.`
        : `${name} fue creada con ${movers.length} ${movers.length === 1 ? 'habitante' : 'habitantes'}.`,
    );
  }

  select(id: string | null): void {
    this.selectedId.set(id);
  }

  // ---------- Internos ----------
  private touch(selectId?: string): void {
    this.version.update((v) => v + 1);
    if (selectId) this.selectedId.set(selectId);
  }

  private newId(prefix: string): string {
    return `${prefix}${++this.counter}`;
  }

  private seed(): void {
    const city = (name: string) => {
      const c: CityNode = { id: this.newId('c'), type: 'city', name };
      this.graph.addNode(c);
      return c.id;
    };
    const person = (name: string, age: number, cityId: string) => {
      const p: PersonNode = { id: this.newId('p'), type: 'person', name, age, cityId };
      this.graph.addNode(p);
      this.graph.addEdge(p.id, cityId);
      return p.id;
    };

    const cali = city('Cali');
    const medellin = city('Medellín');
    const bogota = city('Bogotá');

    const valentina = person('Valentina', 24, cali);
    const santiago = person('Santiago', 27, cali);
    const camila = person('Camila', 22, cali);
    const mateo = person('Mateo', 30, medellin);
    const sofia = person('Sofía', 26, medellin);
    const daniel = person('Daniel', 29, medellin);
    const laura = person('Laura', 25, bogota);
    const andres = person('Andrés', 31, bogota);
    const juliana = person('Juliana', 23, bogota);

    const friendships: [string, string][] = [
      [valentina, santiago], [valentina, camila], [santiago, camila],
      [mateo, sofia], [sofia, daniel], [mateo, daniel],
      [laura, andres], [andres, juliana], [laura, juliana],
      // amistades entre ciudades
      [valentina, mateo], [sofia, laura], [daniel, andres], [camila, juliana],
    ];
    friendships.forEach(([a, b]) => this.graph.addEdge(a, b));
  }
}

const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });
