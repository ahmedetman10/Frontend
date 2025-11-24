import { TestBed } from '@angular/core/testing';

import { ShapeCreatorService } from './shape-creator-service';

describe('ShapeCreatorService', () => {
  let service: ShapeCreatorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ShapeCreatorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
