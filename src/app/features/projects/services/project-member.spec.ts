import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
import { ProjectMember } from './project-member';

describe('ProjectMember', () => {
  let service: ProjectMember;
  let httpTesting: HttpTestingController;
  const apiUrl = `${environment.workFlowApiUrl}/api/projects`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectMember);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('gets paged project members with pagination params', () => {
    service.getProjectMembers('project-1', 2, 25).subscribe();

    const request = httpTesting.expectOne(
      req => req.url === `${apiUrl}/project-1/members`
        && req.method === 'GET'
        && req.params.get('pageNumber') === '2'
        && req.params.get('pageSize') === '25'
    );
    request.flush({ items: [], pageNumber: 2, pageSize: 25, totalPages: 0, totalRecords: 0 });
  });

  it('adds a project member', () => {
    const requestBody = { userId: 'user-1', role: 'Member' };

    service.addProjectMember('project-1', requestBody).subscribe();

    const request = httpTesting.expectOne(`${apiUrl}/project-1/members`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(requestBody);
    request.flush({ id: 'user-1' });
  });

  it('updates a project member role', () => {
    const requestBody = { role: 'Admin' };

    service.updateProjectMemberRole('project-1', 'user-1', requestBody).subscribe();

    const request = httpTesting.expectOne(`${apiUrl}/project-1/members/user-1/role`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(requestBody);
    request.flush(null);
  });

  it('removes a project member using the real user ID', () => {
    service.removeProjectMember('project-1', 'user-1').subscribe();

    const request = httpTesting.expectOne(`${apiUrl}/project-1/members/user-1`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});
