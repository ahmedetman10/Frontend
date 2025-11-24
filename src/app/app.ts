import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {DrawingCanvas} from '../Components/drawing-canvas/drawing-canvas';
import {ToolBar} from '../Components/tool-bar/tool-bar';
import { TopBar } from "../Components/top-bar/top-bar";

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DrawingCanvas, ToolBar, TopBar],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('PaintFrontend');
}
