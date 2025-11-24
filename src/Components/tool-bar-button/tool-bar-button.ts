import {Component, Input} from '@angular/core';

@Component({
  selector: 'app-tool-bar-button',
  imports: [],
  templateUrl: './tool-bar-button.html',
  styleUrl: './tool-bar-button.css',
})
export class ToolBarButton {
  @Input() icon: string = 'cursor';
  @Input() isSelected : boolean = false;
}
