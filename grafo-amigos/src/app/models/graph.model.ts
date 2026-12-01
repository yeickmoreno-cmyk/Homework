/**
 * Grafo NO dirigido implementado con lista de adyacencia
 * (siguiendo los métodos vistos en clase: addNode, searchNode,
 * printAdjacency, addEdge, isEmpty, removeNode, print).
 */

export interface PersonNode {
  id: string;
  type: 'person';
  name: string;
  age: number;
  /** Cada persona referencia exactamente UNA ciudad */
  cityId: string;
}

export interface CityNode {
  id: string;
  type: 'city';
  name: string;
}

export type GraphNode = PersonNode | CityNode;

export interface GraphLink {
  source: string;
  target: string;
  /** 'lives' = persona ↔ ciudad, 'friend' = persona ↔ persona */
  kind: 'lives' | 'friend';
}

export class Graph {
  nodes: GraphNode[] = [];
  adjList: Record<string, string[]> = {};

  isEmpty(): boolean {
    return this.nodes.length === 0;
  }

  searchNode(id: string): GraphNode | undefined {
    if (this.isEmpty()) return undefined;
    return this.nodes.find((n) => n.id === id);
  }

  addNode(node: GraphNode): boolean {
    if (this.searchNode(node.id)) return false;
    this.nodes.push(node);
    this.adjList[node.id] = [];
    return true;
  }

  hasEdge(a: string, b: string): boolean {
    return !!this.adjList[a]?.includes(b);
  }

  addEdge(a: string, b: string): boolean {
    if (a === b || !this.searchNode(a) || !this.searchNode(b) || this.hasEdge(a, b)) {
      return false;
    }
    this.adjList[a].push(b);
    this.adjList[b].push(a);
    return true;
  }

  removeEdge(a: string, b: string): void {
    if (this.adjList[a]) this.adjList[a] = this.adjList[a].filter((x) => x !== b);
    if (this.adjList[b]) this.adjList[b] = this.adjList[b].filter((x) => x !== a);
  }

  removeNode(id: string): boolean {
    if (!this.searchNode(id)) return false;
    for (const other of [...(this.adjList[id] ?? [])]) this.removeEdge(id, other);
    delete this.adjList[id];
    this.nodes = this.nodes.filter((n) => n.id !== id);
    return true;
  }

  /** Número de conexiones de un nodo */
  degree(id: string): number {
    return this.adjList[id]?.length ?? 0;
  }

  printAdjacency(id: string): void {
    const node = this.searchNode(id);
    if (node) console.log(`${node.name} →`, this.adjList[id].map((x) => this.searchNode(x)?.name));
  }

  printGraph(): void {
    console.log('Lista de adyacencia:', this.adjList);
  }

  /** Personas que viven en una ciudad en particular */
  getPeopleByCity(cityId: string): PersonNode[] {
    return this.nodes.filter((n): n is PersonNode => n.type === 'person' && n.cityId === cityId);
  }

  /** Aristas únicas (cada par una sola vez) para dibujar */
  getLinks(): GraphLink[] {
    const links: GraphLink[] = [];
    const seen = new Set<string>();
    for (const a of Object.keys(this.adjList)) {
      for (const b of this.adjList[a]) {
        const key = [a, b].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        const na = this.searchNode(a);
        const nb = this.searchNode(b);
        const kind = na?.type === 'city' || nb?.type === 'city' ? 'lives' : 'friend';
        links.push({ source: a, target: b, kind });
      }
    }
    return links;
  }
}
