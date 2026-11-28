import { Component, inject } from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Project } from '../services/project';

@Component({
  selector: 'app-project-form',
  imports: [ReactiveFormsModule],
  templateUrl: './project-form.html',
  styleUrl: './project-form.scss',
})
export class ProjectForm {

  private readonly projectService = inject(Project);

  projectForm = new FormGroup({

    name: new FormControl('', [
      Validators.required,
      Validators.minLength(3)
    ]),

    description: new FormControl('', [
      Validators.required
    ]),

    projectStatus : new FormControl('Active', Validators.required),

    members: new FormArray([]),

    tasks: new FormArray([])

  });


  // ================= MEMBERS =================

  get members(): FormArray {
    return this.projectForm.get('members') as FormArray;
  }

  createMember(): FormGroup {
    return new FormGroup({

      userId: new FormControl('', [
        Validators.required
      ]),

      role: new FormControl('Member', [
        Validators.required
      ])

    });
  }

  addMember(): void {
    this.members.push(this.createMember());
  }

  removeMember(index: number): void {
    this.members.removeAt(index);
  }


  // ================= TASKS =================

  get tasks(): FormArray {
    return this.projectForm.get('tasks') as FormArray;
  }

  createTask(): FormGroup {
    return new FormGroup({

      title: new FormControl('', [
        Validators.required,
        Validators.minLength(3)
      ]),

      description: new FormControl(''),

      priority: new FormControl('Medium', [
        Validators.required
      ]),

      dueDate: new FormControl(null)

    });
  }

  addTask(): void {
    this.tasks.push(this.createTask());
  }

  removeTask(index: number): void {
    this.tasks.removeAt(index);
  }


  // ================= SUBMIT =================

  submit(): void {

    if (this.projectForm.invalid) {

      this.projectForm.markAllAsTouched();

      console.log('Form is invalid');

      return;
    }

    const request = 
    {
      name : this.projectForm.controls.name.value!,
      description : this.projectForm.controls.description.value!,
      projectStatus : this.projectForm.controls.projectStatus.value!
    }

    this.projectService.createProject(request).subscribe(
      {
        next : (response : any) =>
        {
          console.log('Project created successfully');
          console.log(response);
        },
        error : (error: any) =>
        {
          console.error('Failed to create project');
        }
      }
    )
  }
}