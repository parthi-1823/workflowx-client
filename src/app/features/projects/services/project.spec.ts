import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
import { Project } from './project';

describe('Project', () => {
  let service: Project;
  let httpTesting: HttpTestingController;
  const apiUrl = `${environment.workFlowApiUrl}/api/Projects`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(Project);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('should be created', () => expect(service).toBeTruthy());

  it('creates a project', () => {
    service.createProject({ name: 'Project' } as never).subscribe();
    const request = httpTesting.expectOne(apiUrl);
    expect(request.request.method).toBe('POST');
    request.flush({ id: 'project-1' });
  });

  it('gets filtered projects', () => {
    service.getProjects({ pageNumber: 2, pageSize: 25, projectStatus: 'Active', search: 'workflow', sortBy: 'name', sortOrder: 'asc' }).subscribe();
    const request = httpTesting.expectOne(req => req.url === apiUrl && req.method === 'GET');
    expect(request.request.params.get('pageNumber')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('25');
    expect(request.request.params.get('projectStatus')).toBe('Active');
    expect(request.request.params.get('search')).toBe('workflow');
    expect(request.request.params.get('sortBy')).toBe('name');
    expect(request.request.params.get('sortOrder')).toBe('asc');
    request.flush({ items: [], pageNumber: 2, pageSize: 25, totalPages: 0, totalRecords: 0 });
  });

  it('gets project details and dashboard', () => {
    service.getProjectById('project-1').subscribe();
    const details = httpTesting.expectOne(`${apiUrl}/project-1`);
    expect(details.request.method).toBe('GET');
    details.flush({});

    service.getProjectDashboard('project-1').subscribe();
    const dashboard = httpTesting.expectOne(`${apiUrl}/project-1/dashboard`);
    expect(dashboard.request.method).toBe('GET');
    dashboard.flush({});
  });
});
