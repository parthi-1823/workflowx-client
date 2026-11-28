
import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { ProjectTask } from '../../services/project-task';

import {
  ProjectSignalr,
  TaskUpdatedEvent
} from '../../../../core/services/project-signalr';

import { ProjectTaskResponse } from '../../models/project-task';
import { ProjectTaskFilter } from '../../models/project-task-filter';
import { UpdateProjectTaskRequest } from '../../models/project-request-update';
import { ProjectMemberResponse } from '../../models/project-member-response';
import { ProjectMember } from '../../services/project-member';
import { FormsModule } from '@angular/forms';

type BoardStatus =
  | 'Todo'
  | 'InProgress'
  | 'InReview'
  | 'Done'
  | 'Blocked';

interface BoardColumn {
  status: BoardStatus;
  title: string;
  description: string;
}

@Component({
  selector: 'app-project-task-board',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, FormsModule],
  templateUrl: './project-task-board.html',
  styleUrl: './project-task-board.scss'
})
export class ProjectTaskBoard implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly taskService = inject(ProjectTask);
  private readonly memberService = inject(ProjectMember);
  private readonly signalRService = inject(ProjectSignalr);

  readonly projectId = signal('');
  readonly tasks = signal<ProjectTaskResponse[]>([]);
  readonly members = signal<ProjectMemberResponse[]>([]);

  readonly loading = signal(false);
  readonly membersLoading = signal(false);

  readonly errorMessage = signal('');
  readonly updateError = signal('');
  readonly assignmentError = signal('');

  readonly updatingTaskId = signal<string | null>(null);
  readonly assigningTaskId = signal<string | null>(null);
  readonly draggingTaskId = signal<string | null>(null);

  readonly columns: BoardColumn[] = [
    {
      status: 'Todo',
      title: 'To Do',
      description: 'Ready to start'
    },
    {
      status: 'InProgress',
      title: 'In Progress',
      description: 'Currently being worked on'
    },
    {
      status: 'InReview',
      title: 'In Review',
      description: 'Awaiting review'
    },
    {
      status: 'Done',
      title: 'Done',
      description: 'Completed tasks'
    },
    {
      status: 'Blocked',
      title: 'Blocked',
      description: 'Needs attention'
    }
  ];

  private signalRSubscription?: Subscription;
  private currentProjectId?: string;
  private joining = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.errorMessage.set(
        'Project ID is missing from the route.'
      );
      return;
    }

    this.projectId.set(id);
    this.currentProjectId = id;

    this.signalRSubscription =
      this.signalRService.taskUpdated$.subscribe(
        (event: TaskUpdatedEvent) => {
          if (event.projectId === this.currentProjectId) {
            this.loadTasks();
          }
        }
      );

    this.loadTasks();
    this.loadMembers();

    void this.connectToProject(id);
  }

  ngOnDestroy(): void {
    this.signalRSubscription?.unsubscribe();
    this.signalRSubscription = undefined;

    if (this.currentProjectId && this.joining) {
      void this.signalRService.leaveProject().catch(error => {
        console.error(
          '[ProjectTaskBoard] Failed to leave project group:',
          error
        );
      });
    }
  }

  private async connectToProject(
    projectId: string
  ): Promise<void> {
    this.joining = true;

    try {
      await this.signalRService.joinProject(projectId);
    } catch (error) {
      console.error(
        '[ProjectTaskBoard] SignalR connection failed:',
        error
      );

      this.joining = false;
    }
  }

  loadTasks(): void {
    const id = this.projectId();

    if (!id) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const filter: ProjectTaskFilter = {
      projectId: id,
      pageNumber: 1,
      pageSize: 50,
      sortBy: 'title',
      sortOrder: 'asc'
    };

    this.taskService.getProjectTasks(filter).subscribe({
      next: response => {
        this.tasks.set(response.items ?? []);
        this.loading.set(false);

        if ((response.totalRecords ?? 0) > 50) {
          console.warn(
            '[ProjectTaskBoard] More than 50 tasks exist. ' +
            'Only the first 50 tasks are currently loaded.'
          );
        }
      },
      error: error => {
        console.error(
          '[ProjectTaskBoard] Failed to load tasks:',
          error
        );

        this.errorMessage.set(
          'Could not load project tasks. Please try again.'
        );

        this.loading.set(false);
      }
    });
  }

  loadMembers(): void {
    const id = this.projectId();

    if (!id) {
      return;
    }

    this.membersLoading.set(true);
    this.assignmentError.set('');

    this.memberService.getProjectMembers(id, 1, 100).subscribe({
      next: response => {
        this.members.set(response.items ?? []);
        this.membersLoading.set(false);

        console.log(
          '[ProjectTaskBoard] Loaded members:',
          response.items
        );

        console.log(
          '[ProjectTaskBoard] Current task assignments:',
          this.tasks().map(task => ({
            title: task.title,
            assignedUserId: task.assignedUserId
          }))
        );

        if ((response.totalRecords ?? 0) > 100) {
          console.warn(
            '[ProjectTaskBoard] More than 100 project members exist. ' +
            'Only the first 100 members are currently loaded.'
          );
        }
      },
      error: error => {
        console.error(
          '[ProjectTaskBoard] Failed to load project members:',
          error
        );

        this.assignmentError.set(
          'Could not load project members. Refresh and try again.'
        );

        this.membersLoading.set(false);
      }
    });
  }

  tasksFor(status: BoardStatus): ProjectTaskResponse[] {
    return this.tasks().filter(
      task => task.status === status
    );
  }

  trackTask(
    _index: number,
    task: ProjectTaskResponse
  ): string {
    return task.id;
  }

  /**
   * Returns the matching member ID for the task's saved assignment.
   * This is used by the HTML select to display the current assignee.
   */
  selectedAssigneeId(
    task: ProjectTaskResponse
  ): string {
    const assignedUserId =
      task.assignedUserId?.trim() ?? '';

    if (!assignedUserId) {
      return '';
    }

    const matchingMember = this.members().find(
      member =>
        member.userId?.trim().toLowerCase() ===
        assignedUserId.toLowerCase()
    );

    return matchingMember?.userId ?? assignedUserId;
  }

  memberName(
    userId: string | null | undefined
  ): string {
    if (!userId) {
      return 'Unassigned';
    }

    const normalizedUserId = userId.trim().toLowerCase();

    const member = this.members().find(
      item =>
        item.userId?.trim().toLowerCase() ===
        normalizedUserId
    );

    return member?.fullName ?? 'Assigned member';
  }

  onAssigneeChange(
    task: ProjectTaskResponse,
    userId: string
  ): void {
    if (
      this.assigningTaskId() ||
      this.updatingTaskId()
    ) {
      return;
    }

    const currentUserId =
      task.assignedUserId?.trim() ?? '';

    const selectedUserId = userId.trim();

    if (
      currentUserId.toLowerCase() ===
      selectedUserId.toLowerCase()
    ) {
      return;
    }

    this.assigningTaskId.set(task.id);
    this.assignmentError.set('');

    const request$ = selectedUserId
      ? this.taskService.assignProjectTask(
          task.id,
          selectedUserId
        )
      : this.taskService.unassignProjectTask(task.id);

    request$.subscribe({
      next: () => {
        this.tasks.update(tasks =>
          tasks.map(item =>
            item.id === task.id
              ? {
                  ...item,
                  assignedUserId: selectedUserId || null
                }
              : item
          )
        );

        this.assigningTaskId.set(null);
      },
      error: error => {
        console.error(
          '[ProjectTaskBoard] Failed to update task assignment:',
          error
        );

        this.assignmentError.set(
          error?.status === 400
            ? 'This user cannot be assigned to the task. Check project membership.'
            : 'Could not update the task assignment. Please try again.'
        );

        this.assigningTaskId.set(null);

        // Refresh the task data to restore the saved assignment.
        this.loadTasks();
      }
    });
  }

  onDragStart(
    event: DragEvent,
    task: ProjectTaskResponse
  ): void {
    if (
      this.updatingTaskId() ||
      this.assigningTaskId()
    ) {
      event.preventDefault();
      return;
    }

    this.draggingTaskId.set(task.id);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', task.id);
    }
  }

  onDragEnd(): void {
    this.draggingTaskId.set(null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDrop(
    event: DragEvent,
    status: BoardStatus
  ): void {
    event.preventDefault();

    const taskId =
      event.dataTransfer?.getData('text/plain') ||
      this.draggingTaskId();

    this.draggingTaskId.set(null);

    if (!taskId) {
      return;
    }

    const task = this.tasks().find(
      item => item.id === taskId
    );

    if (!task || task.status === status) {
      return;
    }

    this.updateTaskStatus(task, status);
  }

  updateTaskStatus(
    task: ProjectTaskResponse,
    status: BoardStatus
  ): void {
    if (
      task.status === status ||
      this.updatingTaskId() ||
      this.assigningTaskId()
    ) {
      return;
    }

    const request: UpdateProjectTaskRequest = {
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      status,
      dueDate: task.dueDate ?? null
    };

    this.updatingTaskId.set(task.id);
    this.updateError.set('');

    this.taskService.updateProjectTask(
      task.id,
      request
    ).subscribe({
      next: () => {
        this.updatingTaskId.set(null);
        this.loadTasks();
      },
      error: error => {
        console.error(
          '[ProjectTaskBoard] Failed to update task status:',
          error
        );

        this.updateError.set(
          error?.status === 409
            ? 'Another user modified this task. Refresh the board and try again.'
            : 'The task status could not be updated. Please try again.'
        );

        this.updatingTaskId.set(null);
        this.loadTasks();
      }
    });
  }

  priorityLabel(priority: string): string {
    return priority;
  }

  isOverdue(task: ProjectTaskResponse): boolean {
    if (!task.dueDate || task.status === 'Done') {
      return false;
    }

    const dueDate = new Date(task.dueDate);
    const today = new Date();

    dueDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return dueDate < today;
  }
}
