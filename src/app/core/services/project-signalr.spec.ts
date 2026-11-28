import { TestBed } from '@angular/core/testing';

import { ProjectSignalr } from './project-signalr';
import { Auth } from '../auth/auth';

describe('ProjectSignalr', () => {
  let service: ProjectSignalr;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: Auth, useValue: { getToken: () => 'test-token' } }]
    });
    service = TestBed.inject(ProjectSignalr);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
