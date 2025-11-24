import {AfterViewInit, Component, inject} from '@angular/core';
import {KonvaService} from '../../Services/konva-service/konva-service';
import {Shapes} from '../../Models/shapes';

@Component({
  selector: 'app-drawing-canvas',
  imports: [],
  templateUrl: './drawing-canvas.html',
  styleUrl: './drawing-canvas.css',
})
export class DrawingCanvas implements AfterViewInit{

  private konvaService = inject(KonvaService);

  fillColor: string = 'red'
  strokeColor: string = 'green'

  strokeWidth: string = '5';
  brushWidth: string = '10';
  brushOp: string = '1';
  eraserWidth: string = '10';

  x1: any = window.innerWidth / 4
  y1: any = window.innerHeight / 4
  x2: any = window.innerWidth / 2
  y2: any = window.innerHeight / 2


  ngAfterViewInit(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.konvaService.initStage('drawing-canvas', width, height);

    // this.konvaService.drawShape(Shapes.Square);
  }
}
