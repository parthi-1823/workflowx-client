import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
import { ProjectTask } from './project-task';

describe('ProjectTask', () => {
  let service: ProjectTask;
  let httpTesting: HttpTestingController;
  const apiUrl = `${environment.workFlowApiUrl}/api/ProjectTask`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProjectTask);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('should be created', () => expect(service).toBeTruthy());

  it('gets filtered tasks', () => {
    service.getProjectTasks({
      projectId: 'project-1', pageNumber: 1, pageSize: 10,
      search: 'bug', sortBy: 'dueDate', sortOrder: 'asc', status: 'Todo', priority: 'High'
    }).subscribe();

    const request = httpTesting.expectOne(req => req.url === apiUrl && req.method === 'GET');
    expect(request.request.params.get('projectId')).toBe('project-1');
    expect(request.request.params.get('search')).toBe('bug');
    expect(request.request.params.get('sortBy')).toBe('dueDate');
    expect(request.request.params.get('sortOrder')).toBe('asc');
    expect(request.request.params.get('status')).toBe('Todo');
    expect(request.request.params.get('priority')).toBe('High');
    request.flush({ items: [], pageNumber: 1, pageSize: 10, totalPages: 0, totalRecords: 0 });
  });

  it('creates, reads, updates and deletes tasks', () => {
    service.createProjectTask({ title: 'Task', projectId: 'project-1' } as never).subscribe();
    const create = httpTesting.expectOne(apiUrl);
    expect(create.request.method).toBe('POST');
    create.flush('task-1');

    service.getProjectTaskById('task-1').subscribe();
    const get = httpTesting.expectOne(`${apiUrl}/task-1`);
    expect(get.request.method).toBe('GET');
    get.flush({});

    service.updateProjectTask('task-1', { title: 'Updated' } as never).subscribe();
    const update = httpTesting.expectOne(`${apiUrl}/task-1`);
    expect(update.request.method).toBe('PUT');
    update.flush(null);

    service.deleteProjectTask('task-1').subscribe();
    const remove = httpTesting.expectOne(`${apiUrl}/task-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('assigns and unassigns a task', () => {
    service.assignProjectTask('task-1', 'user-1').subscribe();
    const assign = httpTesting.expectOne(`${apiUrl}/task-1/assignee`);
    expect(assign.request.method).toBe('PUT');
    expect(assign.request.body).toEqual({ userId: 'user-1' });
    assign.flush(null);

    service.unassignProjectTask('task-1').subscribe();
    const unassign = httpTesting.expectOne(`${apiUrl}/task-1/assignee`);
    expect(unassign.request.method).toBe('DELETE');
    unassign.flush(null);
  });
});
