import {
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { ProjectTask } from '../services/project-task';
import { Project } from '../services/project';
import { ProjectTaskRequest } from '../models/project-task-request';


@Component({
  selector: 'app-project-task-form',
  imports: [
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './project-task-form.html',
  styleUrl: './project-task-form.scss',
})
export class ProjectTaskForm implements OnInit {

  // =========================================
  // DEPENDENCIES
  // =========================================

  private readonly activatedRoute =
    inject(ActivatedRoute);

  private readonly router =
    inject(Router);

  private readonly projectTaskService =
    inject(ProjectTask);

  private readonly projectService =
    inject(Project);


  // =========================================
  // ROUTE VALUES
  // =========================================

  public projectId =
    this.activatedRoute.snapshot.paramMap.get('id') ?? '';

  public taskId =
    this.activatedRoute.snapshot.paramMap.get('taskId') ?? '';


  // =========================================
  // STATE
  // =========================================

  loadingProject = signal(false);

  loadingTask = signal(false);

  submitting = signal(false);

  errorMessage = signal('');

  projectName = signal('');

  isEditMode = signal(false);


  // =========================================
  // DROPDOWN OPTIONS
  // =========================================

  priorities = [
    'Low',
    'Medium',
    'High',
    'Critical'
  ];

  statuses = [
    'Todo',
    'InProgress',
    'InReview',
    'Done',
    'Blocked',
  ];


  // =========================================
  // FORM
  // =========================================

  taskForm = new FormGroup({

    title: new FormControl(
      '',
      [
        Validators.required,
        Validators.minLength(3)
      ]
    ),

    description: new FormControl(
      '',
      Validators.required
    ),

    taskPriority: new FormControl(
      'Medium',
      Validators.required
    ),

    status: new FormControl(
      'Todo',
      Validators.required
    ),

    dueTime: new FormControl<string | null>(
      null
    )

  });


  // =========================================
  // INIT
  // =========================================

  ngOnInit(): void {

    // Project ID
    this.projectId =
      this.activatedRoute.snapshot
        .paramMap
        .get('id') ?? '';


    // Task ID
    this.taskId =
      this.activatedRoute.snapshot
        .paramMap
        .get('taskId') ?? '';


    // Validate project ID
    if (!this.projectId) {

      this.errorMessage.set(
        'Project ID was not found.'
      );

      return;
    }


    // Load project
    this.loadProject();


    // -----------------------------------------
    // EDIT MODE
    // -----------------------------------------

    if (this.taskId) {

      this.isEditMode.set(true);

      this.loadTask();
    }

  }


  // =========================================
  // LOAD PROJECT
  // =========================================

  loadProject(): void {

    this.loadingProject.set(true);

    this.projectService
      .getProjectById(this.projectId)
      .subscribe({

        next: (project) => {

          this.projectName.set(
            project.name
          );

          this.loadingProject.set(false);
        },

        error: (error) => {

          console.error(
            'Failed to load project:',
            error
          );

          this.errorMessage.set(
            'Failed to load project details.'
          );

          this.loadingProject.set(false);
        }

      });

  }


  // =========================================
  // LOAD TASK
  // =========================================

  loadTask(): void {

    this.loadingTask.set(true);

    this.projectTaskService
      .getProjectTaskById(this.taskId)
      .subscribe({

        next: (task) => {

          console.log(
            'Task details:',
            task
          );


          this.taskForm.patchValue({

            title:
              task.title,

            description:
              task.description,

            taskPriority:
              task.priority,

            status:
              task.status,

            dueTime:
              task.dueDate
                ? this.formatDateForInput(
                    task.dueDate
                  )
                : null

          });


          this.loadingTask.set(false);
        },

        error: (error) => {

          console.error(
            'Failed to load task:',
            error
          );

          this.errorMessage.set(
            'Failed to load task details.'
          );

          this.loadingTask.set(false);
        }

      });

  }


  // =========================================
  // FORMAT DATE
  // =========================================

  private formatDateForInput(
    date: string
  ): string {

    const value =
      new Date(date);


    const year =
      value.getFullYear();

    const month =
      String(
        value.getMonth() + 1
      ).padStart(2, '0');

    const day =
      String(
        value.getDate()
      ).padStart(2, '0');

    const hours =
      String(
        value.getHours()
      ).padStart(2, '0');

    const minutes =
      String(
        value.getMinutes()
      ).padStart(2, '0');


    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }


  // =========================================
  // SUBMIT
  // =========================================

  onSubmit(): void {

    // Validate form
    if (this.taskForm.invalid) {

      this.taskForm.markAllAsTouched();

      return;
    }


    this.submitting.set(true);

    this.errorMessage.set('');


    // =======================================
    // EDIT
    // =======================================

    if (this.isEditMode()) {

      const request = {

        title:
          this.taskForm.controls
            .title.value!,

        description:
          this.taskForm.controls
            .description.value!,

        priority:
          this.taskForm.controls
            .taskPriority.value!,

        status:
          this.taskForm.controls
            .status.value!,

        dueDate:
          this.taskForm.controls
            .dueTime.value
            ? new Date(
                this.taskForm.controls
                  .dueTime.value
              ).toISOString()
            : null

      };


      this.projectTaskService
        .updateProjectTask(
          this.taskId,
          request
        )
        .subscribe({

          next: () => {

            this.submitting.set(false);


            // Navigate to task details
            this.router.navigate([
              '/projects',
              this.projectId,
              'tasks',
              this.taskId
            ]);

          },

          error: (error) => {

            console.error(
              'Failed to update task:',
              error
            );

            this.errorMessage.set(
              'Failed to update task.'
            );

            this.submitting.set(false);
          }

        });

      return;
    }


    // =======================================
    // CREATE
    // =======================================

    const request: ProjectTaskRequest = {

      projectId:
        this.projectId,

      title:
        this.taskForm.controls
          .title.value!,

      description:
        this.taskForm.controls
          .description.value!,

      taskPriority:
        this.taskForm.controls
          .taskPriority.value!,

      dueTime:
        this.taskForm.controls
          .dueTime.value

    };


    this.projectTaskService
      .createProjectTask(request)
      .subscribe({

        next: (response) => {

          this.submitting.set(false);


          // Navigate back to project
          this.router.navigate([
            '/projects',
            this.projectId
          ]);

        },

        error: (error) => {

          console.error(
            'Failed to create task:',
            error
          );

          this.errorMessage.set(
            'Failed to create task.'
          );

          this.submitting.set(false);
        }

      });

  }


  // =========================================
  // CANCEL
  // =========================================

  cancel(): void {

    // Edit → Task details
    if (this.isEditMode()) {

      this.router.navigate([
        '/projects',
        this.projectId,
        'tasks',
        this.taskId
      ]);

      return;
    }


    // Create → Project details
    this.router.navigate([
      '/projects',
      this.projectId
    ]);

  }

}