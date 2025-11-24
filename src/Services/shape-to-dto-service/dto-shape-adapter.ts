import { Injectable } from '@angular/core';
import Konva from 'konva';
import { Dto } from '../../Models/dto'; // Adjust path to your Dto file

@Injectable({
  providedIn: 'root'
})
export class DTOShapeAdapter {

  public getDto(shape: Konva.Shape): Dto {
    const dto = new Dto();

    // 1. Common Properties
    // Database IDs can be null initially, Konva returns empty string if not set
    dto.id = shape.id() || null;

    // Map Konva coordinates to your DTO naming convention
    dto.centerX = shape.x();
    dto.centerY = shape.y();

    dto.rotation = shape.rotation();
    dto.scaleX = shape.scaleX() || 1;
    dto.scaleY = shape.scaleY() || 1;

    // Appearance
    // Convert to string to avoid type issues if Konva returns a gradient object
    dto.stroke = shape.stroke()?.toString() || 'black';
    dto.strokeWidth = shape.strokeWidth();
    dto.fill = shape.fill()?.toString() || 'transparent';

    // 2. Specific Logic based on shape.name()
    switch (shape.name()) {

      case 'square':
        // Both handled safely here
        dto.shapeType = shape.name();
        dto.width = shape.width();
        dto.height = shape.height();
        break;
      case 'rectangle':
        // Both handled safely here
        dto.shapeType = shape.name(); // 'square' or 'rectangle'
        dto.width = shape.width();
        dto.height = shape.height();
        break;

      case 'circle':
        dto.shapeType = 'circle';
        dto.radius = shape.getAttr('radius');
        break;

      case 'ellipse':
        dto.shapeType = 'ellipse';
        dto.radiusX = shape.getAttr('radiusX');
        dto.radiusY = shape.getAttr('radiusY');
        break;

      // --- Explicit Triangle Case ---
      case 'triangle':
        dto.shapeType = 'triangle';
        // Cast to Konva.Line to access points
        dto.points = (shape as Konva.Line).points();
        break;

      // --- Line Case (Includes Brush) ---
      case 'line':
        const line = shape as Konva.Line;
        dto.points = line.points();
        const gco = line.globalCompositeOperation();

        // I didn't want to do that
        // I really didn't
        // But some things have to be done (this is a really, really bad trick)
        // So... dto doesn't save opacity, but I want to save a line's opacity
        // So... well I'll save the opacity in dto.fill, since it can't be used for lines anyways
        // This means though that I have to decode that in the inverse function, getShape() (the method below)
        dto.fill = shape.opacity().toString();
        // Check if this line is actually an Eraser
        if (gco === 'destination-out') {
          dto.shapeType = 'eraser';
        }
        // DETECT HIGHLIGHTER
        else if (gco === 'multiply') {
          dto.shapeType = 'highlighter'; // We use the existing string field!
        }
        // DETECT MARKER (Optional: based on opacity)
        else if (line.opacity() === 0.9) {
          dto.shapeType = 'marker';
        }
        else {
          dto.shapeType = 'line';
        }
        break;

      default:
        // Fallback for safety
        console.warn('ShapeToDto: Unknown shape name:', shape.name());
        dto.shapeType = 'unknown';
    }

    return dto;
  }

  public getShape(dto: Dto): Konva.Shape {

    // 1. Prepare Common Configuration
    // These apply to ALL shapes (x, y, color, scale, id)
    const commonConfig = {
      id: dto.id || undefined, // Konva prefers undefined over null for empty IDs
      x: dto.centerX,          // Map centerX -> x
      y: dto.centerY,          // Map centerY -> y
      rotation: dto.rotation || 0,
      scaleX: dto.scaleX || 1,
      scaleY: dto.scaleY || 1,

      stroke: dto.stroke,
      strokeWidth: dto.strokeWidth,
      fill: dto.fill,

      draggable: true,         // Usually loaded shapes should be draggable
      name: dto.shapeType      // IMPORTANT: Set the name so your extractor works next time!
    };

    // 2. Switch based on the Type string
    switch (dto.shapeType) {

      case 'square':
      case 'rectangle': // Handles 'rect' too if you standardized on that
        return new Konva.Rect({
          ...commonConfig,
          width: dto.width,
          height: dto.height
        });

      case 'circle':
        return new Konva.Circle({
          ...commonConfig,
          radius: dto.radius
        });

      case 'ellipse':
        return new Konva.Ellipse({
          ...commonConfig,
          radiusX: dto.radiusX!,
          radiusY: dto.radiusY!
        });

      // --- Triangle Case ---
      case 'triangle':
        return new Konva.Line({
          ...commonConfig,
          points: dto.points || [],
          closed: true, // This makes it a shape, not just a line
        });

      // --- Line / Brush Case ---
      case 'line':
        return new Konva.Line({
          ...commonConfig,
          points: dto.points || [],
          // Standard line settings to look good
          lineCap: 'round',
          lineJoin: 'round',
          tension: 0,
          // This is not cool, but I explained
          // Why this is the case in the method above inside the case for lines
          opacity: Number(dto.fill)
        });

      // --- Eraser Case ---
      case 'eraser':
        return new Konva.Line({
          ...commonConfig,
          points: dto.points || [],
          lineCap: 'round',
          lineJoin: 'round',
          stroke: '#ffffff', // Visual fallback
          // THE MAGIC PROPERTY:
          globalCompositeOperation: 'destination-out'
        });

      default:
        console.warn(`Unknown shape type in DTO: ${dto.shapeType}`);
        // Return a dummy shape or null (though strict typing expects a Shape)
        return new Konva.Shape(commonConfig);
    }
  }
}
