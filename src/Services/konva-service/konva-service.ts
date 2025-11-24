import {inject, Injectable} from '@angular/core';
import Konva from 'konva';
import {Shapes} from '../../Models/shapes';
import {ShapeFactoryService} from '../shape-factory-service/shape-factory-service';
import {Transformer} from 'konva/lib/shapes/Transformer';
import Shape = Konva.Shape;
import { BackendControllerService } from '../backend-controller-service/backend-controller-service';
import { Dto } from '../../Models/dto';
import { DTOShapeAdapter } from '../shape-to-dto-service/dto-shape-adapter';
import Label = Konva.Label;


@Injectable({
  providedIn: 'root',
})
// This is used to manage the layers and stage and add things to them and remove from them
export class KonvaService {
  public shapeFactory = inject(ShapeFactoryService);
  private backendController = inject(BackendControllerService);
  private dtoShapeAdapter = inject(DTOShapeAdapter);
  private stage!: Konva.Stage;
  private drawingLayer!: Konva.Layer;
  private transformer!: Transformer;
  private isDrawing = false;
  // ADDED STATE: Track if the user is in eraser mode
  private isErasing = false;
  private rotationLabel: Label | undefined;


  initStage(containerId: string, width: number, height: number){
    this.stage = new Konva.Stage({
      container: containerId,
      width,
      height
    });

    this.transformer = new Transformer();
    this.drawingLayer = new Konva.Layer();
    this.stage.add(this.drawingLayer);


    this.drawingLayer.add(this.transformer);


    // Deselect everything if we click on the stage/canvas
    this.stage.on('click tap', (e) => {
      // If we clicked on the stage itself (not a shape) AND we are not erasing, deselect everything
      if (e.target === this.stage && !this.isErasing) {
        this.transformer.nodes([]); // Deselect all nodes
        this.drawingLayer.batchDraw();
      }
    });

    this.setUpKeyboardListeners();



    this.rotationLabel = new Konva.Label({
      visible: false, // Hidden by default
      listening: false, // Ignore clicks so it doesn't interfere
    });

    this.rotationLabel.add(new Konva.Tag({
      fill: 'black',
      pointerDirection: 'down',
      pointerWidth: 10,
      pointerHeight: 10,
      lineJoin: 'round',
      cornerRadius: 5,
    }));

    this.rotationLabel.add(new Konva.Text({
      text: '',
      fontFamily: 'Arial',
      fontSize: 14,
      padding: 5,
      fill: 'white',
    }));

    this.drawingLayer.add(this.rotationLabel);

    console.log("Successfully initialized stage");
  }

  // Call this when the user selects the 'Brush' tool
  enableFreeDraw(type: Shapes): Konva.Line | null {
    this.disableFreeDraw(); // To delete old listeners
    this.disableEraser(); // Ensure eraser is off

    let currentLine: Konva.Line | null = null;


    // 1. MOUSE DOWN: Start the line
    this.stage.on('mousedown.brush touchstart.brush', (e) => {
      // Only draw if we are in "Brush" mode (you might need a check here)
      this.isDrawing = true;

      const pos = this.stage.getPointerPosition();
      if (!pos) return;

      // Create the line using your existing Factory logic
      // Notice: We use your existing 'brush' method!
      currentLine = this.shapeFactory.getBrush(pos, type);

      // Add to layer and disable hit detection while drawing for performance
      currentLine.listening(false);
      this.drawingLayer.add(currentLine);
    });

    // 2. MOUSE MOVE: Add points to the line
    this.stage.on('mousemove.brush touchmove.brush', (e) => {
      if (!this.isDrawing || !currentLine) {
        return;
      }

      // Prevent scrolling on mobile
      e.evt.preventDefault();

      const pos = this.stage.getPointerPosition();
      if (!pos) return;

      // Get old points and add new ones
      const newPoints = currentLine.points().concat([pos.x, pos.y]);
      currentLine.points(newPoints);

      // Efficient redraw
      this.drawingLayer.batchDraw();
    });

    // 3. MOUSE UP: Finish and Save
    this.stage.on('mouseup.brush touchend.brush', () => {
      if (!this.isDrawing) return;

      this.isDrawing = false;

      if (currentLine) {
        // Re-enable hit detection so we can select it later
        currentLine.listening(true);
        this.makeSelectable(currentLine); // Add your selection logic

        // NOW send to backend (Logic matches your drawShape method)
        const toBackend = this.dtoShapeAdapter.getDto(currentLine);
        toBackend.commandType = 'draw'; // or 'brush'
        toBackend.shapeType = 'line'

        this.backendController.post(toBackend, 'draw').subscribe({
          next: (data) => {
              console.log("drawn: ", data);
              if(currentLine) currentLine.id(data.id!);
          },
          error: (err) => {
              currentLine?.destroy();
              this.drawingLayer.batchDraw();
              console.error("Couldn't draw line: ", err);
          }
        });
      }


    });

    return currentLine;


  }

  disableFreeDraw(){
    this.stage.off('.brush');
    this.isDrawing = false;
  }


 // ####################### the added part 
enableEraser() {
  this.disableFreeDraw(); // Always disable drawing first
  this.transformer.nodes([]); // Deselect any shape
  this.drawingLayer.batchDraw();
  
  this.isErasing = true;
  
  let isDragging = false;
  const eraserRadius = 10; // Adjust this to change eraser size

  // 1. MOUSE DOWN: Start erasing
  this.stage.on('mousedown.eraser touchstart.eraser', (e) => {
    isDragging = true;
    const pos = this.stage.getPointerPosition();
    if (!pos) return;

    // Check what we're hovering over
    const intersection = this.drawingLayer.getIntersection(pos);
    
    if (intersection) {
      const shape = intersection as Konva.Shape;
      
      // If it's a line, start erasing parts of it
      if (shape.name() === 'line') {
        this.eraseLineSegment(shape as Konva.Line, pos, eraserRadius);
      } else {
        // For non-line shapes, delete the entire shape
        const id = shape.id();
        if (id) {
          this.deleteShape(id, true);
        }
      }
    }
  });

  // 2. MOUSE MOVE: Erase shapes/line parts the cursor passes over
  this.stage.on('mousemove.eraser touchmove.eraser', (e) => {
    if (!isDragging) {
      return;
    }

    // Prevent scrolling on mobile
    e.evt.preventDefault();
    
    const pos = this.stage.getPointerPosition();
    if (!pos) return;
    
    const intersection = this.drawingLayer.getIntersection(pos);
    
    if (intersection) {
      const isDeletable = 
        intersection.name() !== 'transformer' && 
        (intersection.nodeType !== 'Layer') && 
        (intersection.getParent() !== this.transformer);

      if (isDeletable) {
        const shape = intersection as Konva.Shape;
        
        // If it's a line, erase part of it
        if (shape.name() === 'line') {
          this.eraseLineSegment(shape as Konva.Line, pos, eraserRadius);
        } else {
          // For other shapes, delete entirely
          const id = shape.id();
          if (id) {
            this.deleteShape(id, true);
          }
        }
      }
    }
  });

  // 3. MOUSE UP: Stop erasing
  this.stage.on('mouseup.eraser touchend.eraser', () => {
    isDragging = false;
  });
}


// Helper method to erase parts of a line
private eraseLineSegment(line: Konva.Line, eraserPos: { x: number, y: number }, eraserRadius: number) {
  const points = line.points();
  const newSegments: number[][] = [];
  let currentSegment: number[] = [];
  
  // Get the line's absolute transform (handles position, scale, rotation, etc.)
  const transform = line.getAbsoluteTransform();

  // Go through each point pair in the line
  for (let i = 0; i < points.length; i += 2) {
    // Make sure we don't go out of bounds
    if (i + 1 >= points.length) break;
    
    const x = points[i];
    const y = points[i + 1];
    
    // Transform the point to absolute/stage coordinates
    const absolutePoint = transform.point({ x, y });
    
    // Calculate distance from eraser to this transformed point
    const distance = Math.sqrt(
      Math.pow(absolutePoint.x - eraserPos.x, 2) + 
      Math.pow(absolutePoint.y - eraserPos.y, 2)
    );

    // If point is outside eraser radius, keep it
    if (distance > eraserRadius) {
      currentSegment.push(x, y);
    } else {
      // Point is being erased - save current segment if it exists
      if (currentSegment.length >= 4) { // Need at least 2 points (4 values)
        newSegments.push([...currentSegment]);
      }
      currentSegment = [];
    }
  }

  // Don't forget the last segment
  if (currentSegment.length >= 4) { // Need at least 2 points
    newSegments.push(currentSegment);
  }

  // If the line is completely erased, delete it
  if (newSegments.length === 0) {
    const id = line.id();
    if (id) {
      this.deleteShape(id, true);
    }
    return;
  }

  // If we still have one continuous segment, just update the points
  if (newSegments.length === 1) {
    line.points(newSegments[0]);
    this.drawingLayer.batchDraw();
    
    // Update backend with new points
    if (line.id()) {
      this.updateShape(line.id(), 'move');
    }
  } else {
    // Multiple segments - need to split into separate lines
    const originalId = line.id();
    
    // Store all original attributes
    const originalAttrs = {
      stroke: line.stroke(),
      strokeWidth: line.strokeWidth(),
      lineCap: line.lineCap(),
      lineJoin: line.lineJoin(),
      tension: line.tension(),
      opacity: line.opacity(),
      globalCompositeOperation: line.globalCompositeOperation(),
      x: line.x(),
      y: line.y(),
      scaleX: line.scaleX(),
      scaleY: line.scaleY(),
      rotation: line.rotation()
    };
    
    // Delete the original line
    if (originalId) {
      this.deleteShape(originalId, true);
    }
    
    // Create new lines for each segment
    newSegments.forEach((segmentPoints) => {
      if (segmentPoints.length >= 4) { // Need at least 2 points (4 values)
        const newLine = new Konva.Line({
          points: segmentPoints,
          stroke: originalAttrs.stroke,
          strokeWidth: originalAttrs.strokeWidth,
          lineCap: originalAttrs.lineCap,
          lineJoin: originalAttrs.lineJoin,
          tension: originalAttrs.tension,
          opacity: originalAttrs.opacity,
          globalCompositeOperation: originalAttrs.globalCompositeOperation,
          name: 'line',
          draggable: true,
          x: originalAttrs.x,
          y: originalAttrs.y,
          scaleX: originalAttrs.scaleX,
          scaleY: originalAttrs.scaleY,
          rotation: originalAttrs.rotation
        });
        
        this.makeSelectable(newLine);
        this.drawingLayer.add(newLine);
        
        // Send new line to backend
        const toBackend = this.dtoShapeAdapter.getDto(newLine);
        toBackend.commandType = 'draw';
        toBackend.shapeType = 'line';
        
        this.backendController.post(toBackend, 'draw').subscribe({
          next: (data) => {
            newLine.id(data.id!);
            console.log("New line segment created:", data);
          },
          error: (err) => {
            newLine.destroy();
            console.error("Couldn't create line segment:", err);
          }
        });
      }
    });
    
    this.drawingLayer.batchDraw();
  }
}

  
  disableEraser() {
    this.stage.off('.eraser');
    this.isErasing = false;
  }


///#####################################   end of added erase part 

  // Used to setup listening to keyboard keys
  private setUpKeyboardListeners(){
    // We listen to the whole window because the canvas might not always have 'focus'
    window.addEventListener('keydown', (e) => {

      // Check if the key is Delete or Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {

        // Get currently selected shapes from the transformer
        const selectedNodes = this.transformer.nodes();

        // If nothing is selected, do nothing
        if (selectedNodes.length === 0) {
          return;
        }

        // Prevent the default browser behavior (like going back a page)
        e.preventDefault();

        // Loop through selected nodes (usually just one, but good to be future-proof)
        selectedNodes.forEach((node) => {
            const id = node.id();
            if(id) {
                // IMPORTANT: Deselect the node BEFORE deleting it
                // Otherwise the Transformer tries to hold onto a ghost
                this.transformer.nodes([]);

                // Call your existing delete logic
                this.deleteShape(id, true);
            }
        });

        // Update the layer to remove the transformer visuals
        this.drawingLayer.batchDraw();
      }
    });
  }

  private makeSelectable(shape: Shape){
    shape.on('click tap', (event) => {
      // Do not select if we are in erasing mode
      if (this.isErasing) return;

      // Stop event bubbling to prevent the stage from unselecting things
      event.cancelBubble = true;

      // First, check if the clicked element is already the transformer's node.
      // If it is, no action needed.
      if (this.transformer!.nodes().includes(shape)) {
        return;
      }

      // Deselect any previous shape by clearing the transformer's nodes
      this.transformer!.nodes([]);

      // Select the new shape by setting the transformer's nodes
      this.transformer!.nodes([shape]);

      console.log(shape.attrs);

      // Redraw the layer to show the transformer immediately
      const layer = shape.getLayer();
      if (layer) {
        layer.batchDraw();
      }
    });

    // 1. When user finishes dragging (Movement)
    shape.on('dragend', () => {
        // Only update if it has an ID (was saved previously)
        if (shape.id()) {
            this.updateShape(shape.id(), 'move');
        }
    });


    // Handle Rotation
    // Local variable to store the starting state
    let startRotation = 0;

    // Capture state & Prepare Label
    shape.on('transformstart', () => {
      startRotation = shape.rotation();

      // Bring label to top so it's visible over other shapes
      this.rotationLabel!.moveToTop();
    });

    // Update the Label Position & Text
    shape.on('transform', () => {

      // Calculate Angle (0-360)
      let angle = Math.round(shape.rotation() % 360);
      if (angle < 0) angle += 360;

      // Position Label above the shape
      // getClientRect() finds the visual boundaries (handles rotation correctly)
      const box = shape.getClientRect();
      this.rotationLabel!.position({
        x: box.x + box.width / 2,
        y: box.y - 30 // Floating slightly above
      });

      // Update Text
      this.rotationLabel!.getText().text(`${angle}°`);
      this.rotationLabel!.show();
    });

    // 3. END: Hide Label & Sync with Backend
    shape.on('transformend', () => {
      // Hide the label immediately
      this.rotationLabel!.hide();

      if (shape.id()) {
        const currentRotation = shape.rotation();
        const rotationDiff = Math.abs(currentRotation - startRotation);

        // Use epsilon (0.1) because floats are rarely exactly 0
        const command = rotationDiff > 0.1 ? 'rotate' : 'resize';

        console.log(shape.attrs);
        console.log(command);

        this.updateShape(shape.id(), command);
      }
    });
  }

  // I wanted to add a new parameter to drawShape() but doing that would require SIGNIFICANT changes so instead
  // I made it return the shape so I can modify it easily
  drawShape(shape: Shapes, backendEnabled: boolean): Konva.Shape{
    this.disableFreeDraw();
    this.disableEraser(); // Ensure eraser is off

    // The frontend draws the shape
    const createdShape = this.shapeFactory.getShape(shape);
    this.makeSelectable(createdShape);
    this.drawingLayer.add(createdShape);
    this.drawingLayer.batchDraw();

    if (backendEnabled){
      let toBackend = this.dtoShapeAdapter.getDto(createdShape);
      toBackend.commandType = 'draw';

      // console.log(toBackend);


      // The shape is sent to the backend through the dto
      this.backendController.post(toBackend,'draw').subscribe(
        {
          next: (data) => {
            // The recieved dto from the backend contains an id, set by the database in the backend, so we set that id
            // in the backend with the shape in the frontend, so the ids matches
            createdShape.id(data.id!);
            console.log("Drawn: ", createdShape.attrs);
          },
          error: (err) => {
              console.error('Could not draw shape from backendController from KonvaService:\n', err);


              // If the server couldn't recieve the shape, then remove the shape
              createdShape.destroy();
              this.drawingLayer.batchDraw();


              alert('Could not save shape. Please checks your connection.');
          },
        }
      )

    }

    return createdShape;

  }

  deleteShape(shapeID: string, isBackendEnabled: boolean){
    // Find the shape in Konva
    // We cast to Konva.Shape because findOne returns a generic Node
    const shape = this.drawingLayer.findOne('#' + shapeID) as Konva.Shape;

    if (!shape) {
      console.error(`Shape with id ${shapeID} not found!`);
      return;
    }

    // Dto to send to the backend
    const toBackend = this.dtoShapeAdapter.getDto(shape); // This is to copy the data from dto to the shape, so the backend receives the shape's attributes
    toBackend.id = shapeID;
    toBackend.shapeType = shape.name();
    toBackend.commandType = 'delete';


    // Remove shape
    shape.destroy();

    // Refresh canvas
    this.drawingLayer.batchDraw();

    console.log("Deleted: ", toBackend);

    // Send to Backend
    if (isBackendEnabled){
      this.backendController.put(toBackend,'update').subscribe({
      next: () => {
        console.log('Shape deleted successfully on server');
      },
      error: (err) => {
        console.error('Server failed to delete. Data desync!', err);

        // alert('Failed to delete. Please refresh.');
      }
    });
    }
  }

  saveAsJson(){
    const json = this.stage.toJSON()

    // To make it downloadable we need a blob object
    // We create the blob object
    const blob = new Blob([json], { type: 'application/json' });



    // Create a temporary URL for the Blob
    const url = window.URL.createObjectURL(blob);
    const suggestedFileName: string = "Drawing.json"

    // Create a temporary <a> tag and trigger the download
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = suggestedFileName; // Set the desired file name
    anchor.click(); // Programmatically click the link to start the download

    // Clean up: Revoke the object URL after the download starts
    // Use a timeout for Firefox compatibility
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 100);

  }

  loadJsonFile(file: string){
    try{

    }
    catch{

    }
  }

  undo(){
    this.backendController.get('undo').subscribe({
      next: (data) => {
        // The recieved dto contains a command type which is the command that was done and now wants to be undone
        // It also contains the id of the shape that we are going to deal with
        const id = data.id;
        const shape = this.drawingLayer.findOne('#' + id);
        const command = data.commandType;
        console.log(data);
        if (command == 'draw'){
          // Sending the delete here to the backend causes errors
          // By sending an undo to the backend, it for example deletes the top element in the stack
          // So here I only need to delete it from the frontend, as it was already deleted in the backend
          // This is why sending a delete here to the backend causes errors, cause I am trying to delete something that was already deleted
          shape?.destroy();
        }
        else if (command == 'delete'){
          const shape = this.drawShape(data.shapeType as Shapes, false); // drawShape takes a Shapes type
          const attributes = this.dtoShapeAdapter.getShape(data).attrs;
          shape.setAttrs(attributes);
          this.drawingLayer.batchDraw();
        }
        else if (command == 'move' || command == 'resize' || command=='rotate' || command=='recolor'){
          const newShape = this.dtoShapeAdapter.getShape(data);
          newShape.id(data.id);
          shape!.setAttrs(newShape.attrs);
        }
      },
      error: (err) => {
        alert("Couldn't perform undo");
        console.error("Couldn't perform undo\n dto= ", err);
      }
    });
  }

  redo(){
    // Still need to fix redoing a deleted shape :(
    this.backendController.get('redo').subscribe({
      next: (data) => {
        // The recieved dto contains a command type which is the command that was done and now wants to be undone
        // It also contains the id of the shape that we are going to deal with
        const id = data.id;
        const shape = this.drawingLayer.findOne('#' + id);
        const command = data.commandType;
        console.log("From redo: ",data);
        // console.log(data);
        if (command == 'draw'){
          const shape = this.drawShape(data.shapeType as Shapes, false); // drawShape takes a Shapes type
          const attributes = this.dtoShapeAdapter.getShape(data).attrs;
          shape.setAttrs(attributes);
          this.drawingLayer.batchDraw();

          // Doing this fixes a bug where where redoing a curved line, it returns as a straight line
          // No need to redraw the stage for whatever reason idk
          // if (data.shapeType == 'line'){
          //   (shape as Konva.Line).points(data.points);
          // }

        }
        else if (command == 'delete'){
          // Sending the delete here to the backend causes errors
          // By sending an undo to the backend, it for example deletes the top element in the stack
          // So here I only need to delete it from the frontend, as it was already deleted in the backend
          // This is why sending a delete here to the backend causes errors, cause I am trying to delete something that was already deleted
          shape?.destroy();
        }
        else if (command == 'move' || command == 'resize' || command=='rotate' || command=='recolor'){
          const newShape = this.dtoShapeAdapter.getShape(data).attrs;
          newShape.id = data.id;
          shape!.setAttrs(newShape);
        }
      },
      error: (err) => {
        alert("Couldn't perform redo");
        console.error("Couldn't perform redo\n dto= ", err);
      }
    })
  }

  updateShape(shapeID: string, commandType: string) {
    // 1. Find the shape
    const shape = this.drawingLayer.findOne('#' + shapeID) as Konva.Shape;

    if (!shape) {
      console.warn('Update failed: Shape not found');
      return;
    }

    // 2. Convert current state (x, y, scale, etc.) to DTO
    const toBackend = this.dtoShapeAdapter.getDto(shape);
    toBackend.commandType = commandType;

    // 3. Send to Backend
    // We use the 'update' endpoint
    this.backendController.put(toBackend, 'update').subscribe({
      next: (data) => {
        console.log('Update synced with server.');
        console.log(data);
      },
      error: (err) => {
        console.error('Update failed!', err);
        // Advanced: Here you would move the shape BACK to its old position
        // (Requires saving "prevPosition" before dragging)
        alert('Connection lost. Shape update not saved.');
      }
    });
  }

}