
import { CommonModule, DatePipe } from '@angular/common';
import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  signal
} from '@angular/core';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { Subscription } from 'rxjs';

import { ProjectTask } from '../services/project-task';
import { ProjectSignalr, TaskUpdatedEvent } from '../../../core/services/project-signalr';


@Component({
  selector: 'app-project-task-details',
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './project-task-details.html',
  styleUrl: './project-task-details.scss',
})
export class ProjectTaskDetails implements OnInit, OnDestroy {

  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly projectTaskService = inject(ProjectTask);
  private readonly signalRService = inject(ProjectSignalr);
  private readonly router = inject(Router);

  private signalRSubscription?: Subscription;

  projectId = signal('');
  taskId = signal('');
  task = signal<any>(null);
  loading = signal<boolean>(false);
  errorMessage = signal('');
  deleting = signal(false);

  assignedUserId = signal('');
  assigning = signal(false);
  assignmentMessage = signal('');

  ngOnInit(): void {
    const projectId =
      this.activatedRoute.snapshot.paramMap.get('id');

    const taskId =
      this.activatedRoute.snapshot.paramMap.get('taskId');

    if (!projectId || !taskId) {
      this.errorMessage.set(
        'Project or Task ID was not found.'
      );
      this.loading.set(false);
      return;
    }

    this.projectId.set(projectId);
    this.taskId.set(taskId);

    this.loadTask();

    // Connect to real-time updates for this project.
    void this.connectToProject(projectId);
  }

  private async connectToProject(
    projectId: string
  ): Promise<void> {

    // Listen before joining the group so we don't miss
    // an event immediately after joining.
    this.signalRSubscription =
      this.signalRService.taskUpdated$.subscribe(
        (event: TaskUpdatedEvent) => {

          const isCurrentProject =
            event.projectId === this.projectId();

          const isCurrentTask =
            event.taskId === this.taskId();

          if (isCurrentProject && isCurrentTask) {
            console.log(
              'Real-time task update received:',
              event
            );

            this.loadTask();
          }
        }
      );

    try {
      await this.signalRService.joinProject(projectId);

      console.log(
        'Connected to project updates:',
        projectId
      );
    } catch (error) {
      console.error(
        'SignalR connection failed:',
        error
      );

      // Task details still work through the normal HTTP API.
      // Real-time updates will be unavailable until connected.
    }
  }

  ngOnDestroy(): void {
    this.signalRSubscription?.unsubscribe();
    this.signalRSubscription = undefined;

    // Leave the project group when this page is destroyed.
    void this.signalRService.leaveProject().catch(error => {
      console.error(
        'Failed to leave SignalR project group:',
        error
      );
    });
  }

  assignTask(): void {
    const userId = this.assignedUserId().trim();

    if (!userId) {
      this.assignmentMessage.set(
        'Please enter a user ID.'
      );
      return;
    }

    this.assigning.set(true);
    this.assignmentMessage.set('');

    this.projectTaskService
      .assignProjectTask(this.taskId(), userId)
      .subscribe({
        next: () => {
          this.assigning.set(false);

          this.assignmentMessage.set(
            'Task assigned successfully.'
          );

          this.loadTask();
        },
        error: (error) => {
          console.error(
            'Failed to assign task:',
            error
          );

          this.assignmentMessage.set(
            'Failed to assign task.'
          );

          this.assigning.set(false);
        }
      });
  }

  unassignTask(): void {
    const confirmed = confirm(
      'Are you sure you want to unassign this task?'
    );

    if (!confirmed) {
      return;
    }

    this.assigning.set(true);
    this.assignmentMessage.set('');

    this.projectTaskService
      .unassignProjectTask(this.taskId())
      .subscribe({
        next: () => {
          this.assigning.set(false);
          this.assignedUserId.set('');

          this.assignmentMessage.set(
            'Task unassigned successfully.'
          );

          this.loadTask();
        },
        error: (error) => {
          console.error(
            'Failed to unassign task:',
            error
          );

          this.assignmentMessage.set(
            'Failed to unassign task.'
          );

          this.assigning.set(false);
        }
      });
  }

  deleteTask(): void {
    const confirmed = confirm(
      'Are you sure you want to delete this task?'
    );

    if (!confirmed) {
      return;
    }

    this.deleting.set(true);
    this.errorMessage.set('');

    this.projectTaskService
      .deleteProjectTask(this.taskId())
      .subscribe({
        next: () => {
          this.deleting.set(false);

          void this.router.navigate([
            '/projects',
            this.projectId()
          ]);
        },
        error: (error) => {
          console.error(
            'Failed to delete task:',
            error
          );

          this.errorMessage.set(
            'Failed to delete task.'
          );

          this.deleting.set(false);
        }
      });
  }

  loadTask(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.projectTaskService
      .getProjectTaskById(this.taskId())
      .subscribe({
        next: (response) => {
          this.task.set(response);

          this.assignedUserId.set(
            response.assignedUserId ?? ''
          );

          this.loading.set(false);
        },
        error: (error) => {
          console.error(
            'Unable to load task details:',
            error
          );

          this.errorMessage.set(
            'Unable to load task details.'
          );

          this.loading.set(false);
        }
      });
  }
}
