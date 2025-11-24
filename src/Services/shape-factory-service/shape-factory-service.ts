import {inject, Injectable} from '@angular/core';
import {Shapes} from '../../Models/shapes';
import {ShapeCreatorService} from '../shape-creator-service/shape-creator-service';
import Konva from 'konva';
import Shape = Konva.Shape;
// import {Transformer} from 'konva/lib/shapes/Transformer';



@Injectable({
  providedIn: 'root',
})
export class ShapeFactoryService {
  private shapeCreatorService = inject(ShapeCreatorService)
  private shapeName: string = 'shape';
  private numOfCreatedShapes = 0;
  protected penColor: string = '#0000ff';          // Blue
  protected markerColor: string = '#ff0000';       // Red
  protected highlighterColor: string = '#00ff00';  // Green
  
  // Offset settings - adjust these values as needed
  private offsetX: number = 20;  // Horizontal offset per shape
  private offsetY: number = 20;  // Vertical offset per shape

  setBrushStrokeColor(type: Shapes, strokeColor : string){
    switch (type){
      case Shapes.Pen:
        this.penColor = strokeColor;
        break;

      case Shapes.Marker:
        this.markerColor = strokeColor;
        break;

      case Shapes.Highlighter:
        this.highlighterColor = strokeColor;
        break;
    }
  }

  getShape(shape: Shapes){
    let createdShape: Shape;
    switch (shape){
      case Shapes.Circle:
        createdShape = this.shapeCreatorService.circle();
        this.shapeName = 'circle';
        break;

      case Shapes.Square:
        createdShape = this.shapeCreatorService.square();
        this.shapeName = 'square';
        break;

      case Shapes.Rectangle:
        createdShape = this.shapeCreatorService.rect();
        this.shapeName = 'rectangle';
        break;

      case Shapes.Triangle:
        createdShape = this.shapeCreatorService.triangle();
        this.shapeName = 'triangle';
        break;

      case Shapes.Ellipse:
        createdShape = this.shapeCreatorService.ellipse();
        this.shapeName = 'ellipse';
        break;

      case Shapes.Line:
        createdShape = this.shapeCreatorService.line();
        this.shapeName = 'line';
        break;

      default:
        console.error("Shape not defined");

    }

    createdShape!.name(this.shapeName);

    ///------------------------------------------------------------
    /// added this part for the offset
    
    /// apply offset based on number of created shapes
    ///new 2 variables to hold the previous coordinates
    ///we made the offset in x and y to be very disticnt
    const currentX = createdShape!.x();
    const currentY = createdShape!.y();

    createdShape!.x(currentX + (this.numOfCreatedShapes * this.offsetX));
    createdShape!.y(currentY + (this.numOfCreatedShapes * this.offsetY));
    
    /// increment counter
    this.numOfCreatedShapes++;

    return createdShape!;
  }

  getBrush(pos: any, type: Shapes){
    let createdShape;
    switch (type){
      case Shapes.Pen:
        createdShape = this.shapeCreatorService.brush(pos);
        // Standard Pen: Solid, Normal blending
        createdShape.stroke(this.penColor);
        createdShape.opacity(1);
        createdShape.globalCompositeOperation('source-over');
        break;

      case Shapes.Marker:
        createdShape = this.shapeCreatorService.brush(pos);
        // Marker: Usually solid, but you might want slight transparency
        // to simulate ink buildup if they draw over the same spot twice.
        createdShape.strokeWidth(20);
        createdShape.stroke(this.markerColor);
        createdShape.opacity(0.9);
        createdShape.globalCompositeOperation('source-over');
        break;

      case Shapes.Highlighter:
        createdShape = this.shapeCreatorService.brush(pos);
        // Highlighter: THE MAGIC SETTINGS
        // 1. Low Opacity: So you can see through it
        createdShape.opacity(0.4);
        createdShape.stroke(this.highlighterColor);
        // 2. Multiply Blend: Ensures it "tints" what is underneath
        // instead of washing it out white.
        createdShape.globalCompositeOperation('multiply');
        // Optional: Highlighters are usually thicker
        createdShape.strokeWidth(30);
        break;

      case Shapes.Eraser:
        // Don't edit eraser as requested
        createdShape = this.shapeCreatorService.erase(pos);
        break;

      default:
        // Fallback logic
        createdShape = this.shapeCreatorService.brush(pos);
        break;
    }

    createdShape!.name('line');
    return createdShape!;
  }
  
  // Optional: Reset counter if you want to start fresh
  resetShapeCounter() {
    this.numOfCreatedShapes = 0;
  }
}