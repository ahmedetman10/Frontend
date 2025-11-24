import {Component, EventEmitter, inject, Input, Output} from '@angular/core';
import {KonvaService} from '../../Services/konva-service/konva-service';

@Component({
  selector: 'app-top-bar',
  imports: [],
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.css',
})
export class TopBar {
  protected konvaService = inject(KonvaService);

}
