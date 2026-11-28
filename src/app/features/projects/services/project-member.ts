import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResult } from '../../../core/models/paged-result';
import { ProjectMemberResponse } from '../models/project-member-response';
import { AddProjectMemberRequest } from '../models/project-member-request';
import { UpdateProjectMemberRoleRequest } from '../models/update-project-member-role-request';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ProjectMember {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.workFlowApiUrl}/api/projects`;

  getProjectMembers(projectId : string,
    pageNumber : number,
    pageSize : number
  ) : Observable<PagedResult<ProjectMemberResponse>>
  {
    let params = new HttpParams()
    .set('pageNumber', pageNumber)
    .set('pageSize', pageSize);

    return this.http.get<PagedResult<ProjectMemberResponse>>(`${this.apiUrl}/${projectId}/members`,{params});
  }


  addProjectMember(projectId : string ,request : AddProjectMemberRequest) : Observable<{ id : string }>
  {
    return this.http.post<{ id : string }>(`${this.apiUrl}/${projectId}/members`,request);
  }

    updateProjectMemberRole(
    projectId: string,
    userId: string,
    request: UpdateProjectMemberRoleRequest
  ): Observable<void> {

    return this.http.put<void>(
      `${this.apiUrl}/${projectId}/members/${userId}/role`,
      request
    );
  }

  removeProjectMember(projectId : string,
    userId : string
  ) : Observable<void>
  {
    return this.http.delete<void>(`${this.apiUrl}/${projectId}/members/${userId}`);
  }
}
