import { Stage } from "konva/lib/Stage"

export class Dto {
  public id?:  string | null

  // position and dimensions
  // General Properties
  public centerX?: number
  public centerY?: number

  // Specific Properties
  public radius?: number
  public radiusX?: number
  public radiusY?: number
  public height?: number
  public width?: number
  public points?: number[]

  // Scaling and Rotation
  public scaleX: number = 1
  public scaleY: number = 1
  public rotation: number = 0

  // appearance
  public stroke: string = 'yellow'
  public strokeWidth: number = 5;
  public fill?: string

  // factory types
  public commandType?: string;
  public shapeType?: string;


  constructor(){}
}
