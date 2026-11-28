import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { ProjectTaskForm } from './project-task-form';

describe('ProjectTaskForm', () => {
  let component: ProjectTaskForm;
  let fixture: ComponentFixture<ProjectTaskForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectTaskForm],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectTaskForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
