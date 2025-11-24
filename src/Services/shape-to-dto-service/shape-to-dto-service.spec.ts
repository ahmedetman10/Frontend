import { TestBed } from '@angular/core/testing';

import { ShapeToDtoService } from './dto-shape-adapter';

describe('ShapeToDtoService', () => {
  let service: ShapeToDtoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ShapeToDtoService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
