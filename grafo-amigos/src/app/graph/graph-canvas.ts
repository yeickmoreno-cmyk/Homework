import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, effect, input, output, viewChild,
} from '@angular/core';
import * as d3 from 'd3';
import { GraphLink, GraphNode } from '../models/graph.model';

export const CITY_COLORS = ['#0a84ff', '#ff9f0a', '#30d158', '#bf5af2', '#ff375f', '#64d2ff', '#ffd60a'];

interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  type: 'person' | 'city';
  label: string;
  r: number;
  color: string;
}
interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  kind: 'lives' | 'friend';
}

@Component({
  selector: 'app-graph-canvas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg #svg class="canvas" role="img" aria-label="Grafo de amigos y ciudades"></svg>`,
  styles: `
    :host { display: block; position: absolute; inset: 0; }
    .canvas { width: 100%; height: 100%; display: block; cursor: grab; }
    .canvas:active { cursor: grabbing; }
  `,
})
export class GraphCanvas implements OnDestroy {
  readonly nodes = input.required<GraphNode[]>();
  readonly links = input.required<GraphLink[]>();
  readonly selectedId = input<string | null>(null);
  readonly nodeSelected = output<string | null>();

  private readonly svgRef = viewChild.required<ElementRef<SVGSVGElement>>('svg');

  private simNodes: SimNode[] = [];
  private simLinks: SimLink[] = [];
  private simulation?: d3.Simulation<SimNode, SimLink>;
  private root?: d3.Selection<SVGGElement, unknown, null, undefined>;
  private linkLayer?: d3.Selection<SVGGElement, unknown, null, undefined>;
  private nodeLayer?: d3.Selection<SVGGElement, unknown, null, undefined>;
  private resizeObserver?: ResizeObserver;
  private ready = false;

  constructor() {
    // Redibuja cuando cambian los datos
    effect(() => {
      const nodes = this.nodes();
      const links = this.links();
      const svg = this.svgRef().nativeElement;
      if (!this.ready) this.init(svg);
      this.update(nodes, links);
    });
    // Resalta la selección
    effect(() => {
      this.selectedId();
      if (this.ready) this.paintSelection();
    });
  }

  ngOnDestroy(): void {
    this.simulation?.stop();
    this.resizeObserver?.disconnect();
  }

  private init(svgEl: SVGSVGElement): void {
    const svg = d3.select(svgEl);
    this.root = svg.append('g');
    this.linkLayer = this.root.append('g').attr('class', 'links');
    this.nodeLayer = this.root.append('g').attr('class', 'nodes');

    svg.call(
      d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.4, 3])
        .on('zoom', (e) => this.root!.attr('transform', e.transform.toString())),
    ).on('dblclick.zoom', null);
    svg.on('click', () => this.nodeSelected.emit(null));

    const { width, height } = svgEl.getBoundingClientRect();
    this.simulation = d3.forceSimulation<SimNode>()
      .force('link', d3.forceLink<SimNode, SimLink>().id((d) => d.id)
        .distance((l) => (l.kind === 'lives' ? 110 : 150)).strength((l) => (l.kind === 'lives' ? 0.9 : 0.25)))
      .force('charge', d3.forceManyBody().strength(-520))
      .force('collide', d3.forceCollide<SimNode>().radius((d) => d.r + 22))
      .force('x', d3.forceX(width / 2).strength(0.04))
      .force('y', d3.forceY(height / 2).strength(0.04))
      .alphaDecay(0.03)
      .velocityDecay(0.35)
      .on('tick', () => this.tick());

    this.resizeObserver = new ResizeObserver(() => {
      const r = svgEl.getBoundingClientRect();
      (this.simulation!.force('x') as d3.ForceX<SimNode>).x(r.width / 2);
      (this.simulation!.force('y') as d3.ForceY<SimNode>).y(r.height / 2);
      this.simulation!.alpha(0.3).restart();
    });
    this.resizeObserver.observe(svgEl);
    this.ready = true;
  }

  private update(nodes: GraphNode[], links: GraphLink[]): void {
    const cityIds = nodes.filter((n) => n.type === 'city').map((n) => n.id);
    const colorOfCity = (id: string) => CITY_COLORS[cityIds.indexOf(id) % CITY_COLORS.length];
    const old = new Map(this.simNodes.map((n) => [n.id, n]));
    const { width, height } = this.svgRef().nativeElement.getBoundingClientRect();

    this.simNodes = nodes.map((n) => {
      const prev = old.get(n.id);
      const base: SimNode = {
        id: n.id,
        type: n.type,
        label: n.name,
        r: n.type === 'city' ? 34 : 19,
        color: n.type === 'city' ? colorOfCity(n.id) : colorOfCity(n.cityId),
        x: prev?.x ?? width / 2 + (Math.random() - 0.5) * 120,
        y: prev?.y ?? height / 2 + (Math.random() - 0.5) * 120,
      };
      return base;
    });
    this.simLinks = links.map((l) => ({ source: l.source, target: l.target, kind: l.kind }));

    // ----- Aristas -----
    this.linkLayer!.selectAll<SVGLineElement, SimLink>('line')
      .data(this.simLinks, (d) => `${(d.source as SimNode).id ?? d.source}|${(d.target as SimNode).id ?? d.target}`)
      .join(
        (enter) => enter.append('line').attr('opacity', 0).call((s) => s.transition().duration(500).attr('opacity', 1)),
        (u) => u,
        (exit) => exit.transition().duration(300).attr('opacity', 0).remove(),
      )
      .attr('class', (d) => `link ${d.kind}`);

    // ----- Nodos -----
    const self = this;
    this.nodeLayer!.selectAll<SVGGElement, SimNode>('g.node')
      .data(this.simNodes, (d) => d.id)
      .join(
        (enter) => {
          const g = enter.append('g').attr('class', (d) => `node ${d.type}`).attr('opacity', 0);
          g.transition().duration(450).attr('opacity', 1);
          g.append('circle').attr('class', 'halo');
          g.append('circle').attr('class', 'body');
          g.append('text').attr('class', 'initial').attr('dy', '0.35em');
          g.append('text').attr('class', 'label');
          g.on('click', (e: MouseEvent, d) => {
            e.stopPropagation();
            self.nodeSelected.emit(d.id);
          });
          g.call(
            d3.drag<SVGGElement, SimNode>()
              .on('start', (e, d) => {
                if (!e.active) self.simulation!.alphaTarget(0.25).restart();
                d.fx = d.x; d.fy = d.y;
              })
              .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y; })
              .on('end', (e, d) => {
                if (!e.active) self.simulation!.alphaTarget(0);
                d.fx = null; d.fy = null;
              }),
          );
          return g;
        },
        (u) => u,
        (exit) => exit.transition().duration(300).attr('opacity', 0).remove(),
      )
      .each(function (d) {
        const g = d3.select(this);
        g.select('.halo').attr('r', d.r + 7).attr('fill', d.color);
        g.select('.body').attr('r', d.r).attr('fill', d.color);
        g.select('.initial').text(d.type === 'city' ? '' : d.label.charAt(0)).attr('font-size', 15);
        g.select('.label').text(d.label).attr('y', d.r + 17).attr('font-size', d.type === 'city' ? 14 : 12);
      });

    this.simulation!.nodes(this.simNodes);
    (this.simulation!.force('link') as d3.ForceLink<SimNode, SimLink>).links(this.simLinks);
    this.simulation!.alpha(0.9).restart();
    this.paintSelection();
  }

  private tick(): void {
    this.linkLayer!.selectAll<SVGLineElement, SimLink>('line')
      .attr('x1', (d) => (d.source as SimNode).x!)
      .attr('y1', (d) => (d.source as SimNode).y!)
      .attr('x2', (d) => (d.target as SimNode).x!)
      .attr('y2', (d) => (d.target as SimNode).y!);
    this.nodeLayer!.selectAll<SVGGElement, SimNode>('g.node')
      .attr('transform', (d) => `translate(${d.x},${d.y})`);
  }

  /** Atenúa lo que no está conectado con el nodo seleccionado */
  private paintSelection(): void {
    const sel = this.selectedId();
    const neighbors = new Set<string>();
    if (sel) {
      neighbors.add(sel);
      this.simLinks.forEach((l) => {
        const s = (l.source as SimNode).id, t = (l.target as SimNode).id;
        if (s === sel) neighbors.add(t);
        if (t === sel) neighbors.add(s);
      });
    }
    this.nodeLayer!.selectAll<SVGGElement, SimNode>('g.node')
      .classed('selected', (d) => d.id === sel)
      .classed('dim', (d) => !!sel && !neighbors.has(d.id));
    this.linkLayer!.selectAll<SVGLineElement, SimLink>('line')
      .classed('dim', (d) => !!sel && (d.source as SimNode).id !== sel && (d.target as SimNode).id !== sel)
      .classed('active', (d) => !!sel && ((d.source as SimNode).id === sel || (d.target as SimNode).id === sel));
  }
}
