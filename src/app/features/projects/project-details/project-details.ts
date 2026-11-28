
import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  signal
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  debounceTime,
  distinctUntilChanged,
  Subject,
  Subscription
} from 'rxjs';

import { ProjectDetailsModel } from '../models/project-detail';
import { Project } from '../services/project';
import { ProjectDashboard } from '../models/project-dashboard';
import { ProjectTaskResponse } from '../models/project-task';
import { ProjectTask } from '../services/project-task';
import { ProjectTaskFilter } from '../models/project-task-filter';
import { UpdateProjectTaskRequest } from '../models/project-request-update';
import { ProjectMember } from '../services/project-member';
import { ProjectMemberResponse } from '../models/project-member-response';

import {
  ProjectSignalr,
  TaskUpdatedEvent
} from '../../../core/services/project-signalr';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './project-details.html',
  styleUrl: './project-details.scss'
})
export class ProjectDetails implements OnInit, OnDestroy {

  project = signal<ProjectDetailsModel | null>(null);
  dashboard = signal<ProjectDashboard | null>(null);
  loading = signal(false);
  errorMessage = signal('');

  // Task data
  tasks = signal<ProjectTaskResponse[]>([]);
  tasksLoading = signal(false);
  taskserrorMessage = signal('');

  // Inline task update state
  updatingTaskId = signal<string | null>(null);
  taskUpdateError = signal('');

  // Task pagination
  taskPageNumber = signal(1);
  taskPageSize = signal(10);
  taskTotalpages = signal(0);
  taskTotalRecords = signal(0);

  // Task search and filters
  taskSearch = signal('');
  taskStatus = signal('');
  taskPriority = signal('');
  taskSortBy = signal('title');
  taskSortOrder = signal('asc');

  projectMembers = signal<ProjectMemberResponse[]>([]);
  membersLoading = signal(false);
  membersErrorMessage = signal('');

  memberPageNumber = signal(1);
  memberPageSize = signal(10);
  memberTotalPages = signal(0);

  private readonly route = inject(ActivatedRoute);
  private readonly projectService = inject(Project);
  private readonly projectTaskService = inject(ProjectTask);
  private readonly projectMemberService = inject(ProjectMember);
  private readonly signalRService = inject(ProjectSignalr);
  private readonly taskSearchSubject = new Subject<string>();

  private signalRSubscription?: Subscription;
  private searchSubscription?: Subscription;
  private currentProjectId?: string;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.errorMessage.set('Project ID is missing.');
      return;
    }

    this.currentProjectId = id;

    this.searchSubscription = this.taskSearchSubject
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.taskSearch.set(value);
        this.taskPageNumber.set(1);
        this.loadTasks();
      });

    this.loadProject(id);
    this.loadDashboard(id);
    this.loadTasks(id);
    this.loadMembers(id);

    // Subscribe before joining the SignalR project group.
    this.signalRSubscription =
      this.signalRService.taskUpdated$.subscribe(
        (event: TaskUpdatedEvent) => {
          if (event.projectId !== this.currentProjectId) {
            return;
          }

          console.log('[ProjectDetails] Task updated:', event);

          this.loadTasks();
          this.loadDashboard(this.currentProjectId!);
        }
      );

    void this.connectToProject(id);
  }

  private async connectToProject(
    projectId: string
  ): Promise<void> {
    try {
      await this.signalRService.joinProject(projectId);
      console.log('[ProjectDetails] Joined project:', projectId);
    } catch (error) {
      console.error(
        '[ProjectDetails] SignalR connection failed:',
        error
      );
    }
  }

  ngOnDestroy(): void {
    this.signalRSubscription?.unsubscribe();
    this.searchSubscription?.unsubscribe();
    this.taskSearchSubject.complete();

    if (this.currentProjectId) {
      void this.signalRService.leaveProject().catch(error => {
        console.error(
          '[ProjectDetails] Failed to leave project group:',
          error
        );
      });
    }
  }

  // Members placeholder: retains your current UI behaviour.
  // Connect your existing member-loading implementation here.
  loadMembers(id: string): void {
    this.membersLoading.set(false);
  }

  // Load tasks with search, filters, sorting and pagination.
  loadTasks(id: string = this.currentProjectId ?? ''): void {
    if (!id) {
      this.taskserrorMessage.set('Project ID is missing.');
      return;
    }

    this.tasksLoading.set(true);
    this.taskserrorMessage.set('');

    const filter: ProjectTaskFilter = {
      projectId: id,
      pageNumber: this.taskPageNumber(),
      pageSize: this.taskPageSize(),
      search: this.taskSearch().trim(),
      status: this.taskStatus(),
      priority: this.taskPriority(),
      sortBy: this.taskSortBy(),
      sortOrder: this.taskSortOrder()
    };

    this.projectTaskService.getProjectTasks(filter).subscribe({
      next: response => {
        this.tasks.set(response.items ?? []);
        this.taskTotalRecords.set(response.totalRecords ?? 0);
        this.taskTotalpages.set(response.totalPages ?? 0);

        if (response.pageNumber != null) {
          this.taskPageNumber.set(response.pageNumber);
        }

        if (response.pageSize != null) {
          this.taskPageSize.set(response.pageSize);
        }

        this.tasksLoading.set(false);
      },
      error: error => {
        console.error(
          '[ProjectDetails] Failed to load tasks:',
          error
        );

        this.taskserrorMessage.set(
          'Failed to load project tasks. Please try again.'
        );

        this.tasksLoading.set(false);
      }
    });
  }

  onTaskSearchChange(value: string): void {
    this.taskSearchSubject.next(value);
  }

  onTaskStatusChange(value: string): void {
    this.taskStatus.set(value);
    this.resetTaskPage();
  }

  onTaskPriorityChange(value: string): void {
    this.taskPriority.set(value);
    this.resetTaskPage();
  }

  onTaskSortByChange(value: string): void {
    this.taskSortBy.set(value);
    this.loadTasks();
  }

  onTaskSortOrderChange(value: string): void {
    this.taskSortOrder.set(value);
    this.loadTasks();
  }

  onTaskPageSizeChange(value: string): void {
    const size = Number(value);

    if (!Number.isFinite(size) || size < 1) {
      return;
    }

    this.taskPageSize.set(size);
    this.taskPageNumber.set(1);
    this.loadTasks();
  }

  private resetTaskPage(): void {
    this.taskPageNumber.set(1);
    this.loadTasks();
  }

  previousTaskPage(): void {
    if (this.taskPageNumber() > 1) {
      this.taskPageNumber.update(page => page - 1);
      this.loadTasks();
    }
  }

  nextTaskPage(): void {
    if (this.taskPageNumber() < this.taskTotalpages()) {
      this.taskPageNumber.update(page => page + 1);
      this.loadTasks();
    }
  }

  // Update only the status while preserving other task fields.
  updateTaskStatus(
    task: ProjectTaskResponse,
    status: string
  ): void {
    if (status === task.status) {
      return;
    }

    this.updateTask(task, {
      title: task.title,
      description: task.description,
      priority: task.priority,
      status,
      dueDate: task.dueDate
    });
  }

  // Update only the priority while preserving other task fields.
  updateTaskPriority(
    task: ProjectTaskResponse,
    priority: string
  ): void {
    if (priority === task.priority) {
      return;
    }

    this.updateTask(task, {
      title: task.title,
      description: task.description,
      priority,
      status: task.status,
      dueDate: task.dueDate
    });
  }

  private updateTask(
    task: ProjectTaskResponse,
    request: UpdateProjectTaskRequest
  ): void {
    if (this.updatingTaskId()) {
      return;
    }

    this.updatingTaskId.set(task.id);
    this.taskUpdateError.set('');

    this.projectTaskService
      .updateProjectTask(task.id, request)
      .subscribe({
        next: () => {
          this.updatingTaskId.set(null);

          if (this.currentProjectId) {
            this.loadTasks();
            this.loadDashboard(this.currentProjectId);
          }
        },
        error: error => {
          console.error(
            '[ProjectDetails] Failed to update task:',
            error
          );

          this.taskUpdateError.set(
            error?.status === 409
              ? 'This task was modified by another user. Refresh and try again.'
              : 'Failed to update the task. Please try again.'
          );

          this.updatingTaskId.set(null);

          // Reload the server's current values after a failed update.
          this.loadTasks();
        }
      });
  }

  loadDashboard(id: string): void {
    this.projectService.getProjectDashboard(id).subscribe({
      next: response => {
        this.dashboard.set(response);
      },
      error: error => {
        console.error(
          '[ProjectDetails] Failed to load dashboard:',
          error
        );

        this.errorMessage.set(
          'Failed to load project dashboard.'
        );
      }
    });
  }

  loadProject(id: string): void {
    this.loading.set(true);

    this.projectService.getProjectById(id).subscribe({
      next: response => {
        this.project.set(response);
        this.loading.set(false);
      },
      error: error => {
        console.error(
          '[ProjectDetails] Failed to load project:',
          error
        );

        this.errorMessage.set('Failed to load project.');
        this.loading.set(false);
      }
    });
  }
}
