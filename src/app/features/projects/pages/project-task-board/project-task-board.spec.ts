import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';

import { ProjectTaskBoard } from './project-task-board';
import { ProjectSignalr } from '../../../../core/services/project-signalr';

describe('ProjectTaskBoard', () => {
  let component: ProjectTaskBoard;
  let fixture: ComponentFixture<ProjectTaskBoard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectTaskBoard],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: ProjectSignalr,
          useValue: {
            taskUpdated$: new Subject(),
            joinProject: () => Promise.resolve(),
            leaveProject: () => Promise.resolve(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectTaskBoard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
