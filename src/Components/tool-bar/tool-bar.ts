import {Component, inject} from '@angular/core';
import {KonvaService} from '../../Services/konva-service/konva-service';
import {ToolBarButton} from '../tool-bar-button/tool-bar-button';
import {Shapes} from '../../Models/shapes';
//import {NgIf} from "@angular/common"; // Import NgIf for conditional rendering

enum PanelTypes {
  ShapesPanel,
  BrushPanel,
  SelectMode,
  EraserMode, // Added new EraserMode
  None
}


@Component({
  selector: 'app-tool-bar',
  imports: [
    ToolBarButton,
    //NgIf // Make NgIf available for conditional rendering
  ],
  standalone: true, // Assuming this is a standalone component based on imports
  templateUrl: './tool-bar.html',
  styleUrl: './tool-bar.css',
})
export class ToolBar {
    activePanel : PanelTypes = PanelTypes.None;
    protected selectedBrush: Shapes = Shapes.Pen;
    protected activeStrokeColor: string = '#000000'; // Black
    protected penColor: string = '#0000ff';          // Blue
    protected markerColor: string = '#ff0000';        // Red
    protected highlighterColor: string = '#00ff00';   // Green

    protected konvaService = inject(KonvaService);

    toogleSelectMode(){
      if (this.activePanel != PanelTypes.SelectMode){
        this.konvaService.disableFreeDraw();
        // Also disable eraser mode if it was active
        if (this.activePanel === PanelTypes.EraserMode) {
          this.konvaService.disableEraser();
        }
        this.activePanel = PanelTypes.SelectMode;
      }
      else{
        this.activePanel = PanelTypes.None;
      }
    }

    toggleShapesPanel(){
      if (this.activePanel != PanelTypes.ShapesPanel){
        this.konvaService.disableFreeDraw(); // Disable free draw when toggling shapes
        if (this.activePanel === PanelTypes.EraserMode) {
          this.konvaService.disableEraser();
        }
        this.activePanel = PanelTypes.ShapesPanel;
      }
      else{
        this.activePanel = PanelTypes.None;
      }
    }

    toggleBrushPanel(){
      if (this.activePanel != PanelTypes.BrushPanel){
        // When opening brush panel, ensure free draw is enabled and set to default pen
        this.konvaService.enableFreeDraw(this.selectedBrush);
        if (this.activePanel === PanelTypes.EraserMode) {
          this.konvaService.disableEraser();
        }
        this.activePanel = PanelTypes.BrushPanel;
      }
      else{
        this.konvaService.disableFreeDraw(); // Disable free draw when closing brush panel
        this.activePanel = PanelTypes.None;
      }
    }

    // New method for toggling eraser mode
    toggleEraserMode(){
      if (this.activePanel !== PanelTypes.EraserMode){
        this.konvaService.disableFreeDraw(); // Disable drawing if active
        this.konvaService.enableEraser(); // Enable eraser mode
        this.activePanel = PanelTypes.EraserMode;
      } else {
        this.konvaService.disableEraser(); // Disable eraser mode
        this.activePanel = PanelTypes.None;
      }
    }


    selectBrush(type: Shapes){
      // Ensure free draw is enabled when selecting a brush from the panel
      this.konvaService.enableFreeDraw(type);
      // Disable eraser mode if it was active
      if (this.activePanel === PanelTypes.EraserMode) {
        this.konvaService.disableEraser();
      }

      if (type == Shapes.Pen){
        this.activeStrokeColor = this.penColor;
        this.selectedBrush = Shapes.Pen;
      }
      else if (type == Shapes.Marker){
        this.activeStrokeColor = this.markerColor;
        this.selectedBrush = Shapes.Marker;
      }
      else if (type == Shapes.Highlighter){
        this.activeStrokeColor = this.highlighterColor;
        this.selectedBrush = Shapes.Highlighter;
      }
      else if (type == Shapes.Eraser){
        // When selecting eraser from brush panel, directly enable eraser
        this.konvaService.enableEraser();
        this.activePanel = PanelTypes.EraserMode; // Set active panel to EraserMode
        this.selectedBrush = Shapes.Eraser; // This might be redundant if the main eraser button is used more.
      }
    }

    onColorChange(event: any) {
      const newColor = event.target.value;
      this.activeStrokeColor = newColor;
      switch (this.selectedBrush){
        case Shapes.Pen:
          this.penColor = newColor;
          break;

        case Shapes.Marker:
          this.markerColor = newColor;
          break;

        case Shapes.Highlighter:
          this.highlighterColor = newColor;
          break;
      }
      // Update Factory
      this.konvaService.shapeFactory.setBrushStrokeColor(this.selectedBrush, newColor);
    }

  protected readonly PanelTypes = PanelTypes;
  protected readonly Shapes = Shapes;
}