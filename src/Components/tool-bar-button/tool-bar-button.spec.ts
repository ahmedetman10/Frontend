import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToolBarButton } from './tool-bar-button';

describe('ToolBarButton', () => {
  let component: ToolBarButton;
  let fixture: ComponentFixture<ToolBarButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToolBarButton]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ToolBarButton);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
