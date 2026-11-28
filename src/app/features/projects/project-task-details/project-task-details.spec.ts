import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';

import { ProjectTaskDetails } from './project-task-details';
import { ProjectSignalr } from '../../../core/services/project-signalr';

describe('ProjectTaskDetails', () => {
  let component: ProjectTaskDetails;
  let fixture: ComponentFixture<ProjectTaskDetails>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectTaskDetails],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: ProjectSignalr,
          useValue: {
            taskUpdated$: new Subject(),
            joinProject: () => Promise.resolve(),
            leaveProject: () => Promise.resolve(),
            disconnect: () => Promise.resolve(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectTaskDetails);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
