import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GraphCanvas } from './graph/graph-canvas';
import { PeoplePanel } from './panels/people-panel';
import { RegisterPanel } from './panels/register-panel';
import { GraphService } from './services/graph.service';

@Component({
  selector: 'app-root',
  imports: [GraphCanvas, PeoplePanel, RegisterPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="app">
      <div class="stage">
        <app-graph-canvas
          [nodes]="g.nodes()"
          [links]="g.links()"
          [selectedId]="g.selectedId()"
          (nodeSelected)="g.select($event)" />
        <div class="legend glass">
          <span><i class="lg city"></i>Ciudad</span>
          <span><i class="lg person"></i>Persona</span>
          <span><i class="lg line solid"></i>Amistad</span>
          <span><i class="lg line dashed"></i>Vive en</span>
        </div>
      </div>
      <app-people-panel class="left" />
      <app-register-panel class="right" />
    </main>
  `,
})
export class App {
  protected readonly g = inject(GraphService);
}
