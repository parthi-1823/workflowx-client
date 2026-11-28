import { inject, Injectable } from '@angular/core';
import { ProjectTaskFilter } from '../models/project-task-filter';
import { Observable } from 'rxjs';
import { PagedResult } from '../../../core/models/paged-result';
import { ProjectTaskResponse } from '../models/project-task';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ProjectTaskRequest } from '../models/project-task-request';
import { UpdateProjectTaskRequest } from '../models/project-request-update';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ProjectTask {

  private readonly apiUrl = `${environment.workFlowApiUrl}/api/ProjectTask`;
  private readonly http = inject(HttpClient);

  getProjectTasks(filter : ProjectTaskFilter) : Observable<PagedResult<ProjectTaskResponse>>
  {
    let params = new HttpParams()
    .set('projectId', filter.projectId)
    .set('pageNumber', filter.pageNumber)
    .set('pageSize', filter.pageSize);

    if(filter.search)
    {
      params = params.set('search', filter.search)
    }

    if (filter.sortBy) {

      params = params.set(
        'sortBy',
        filter.sortBy
      );

    }


    if (filter.sortOrder) {

      params = params.set(
        'sortOrder',
        filter.sortOrder
      );

    }


    if (filter.status) {

      params = params.set(
        'status',
        filter.status
      );

    }


    if (filter.priority) {

      params = params.set(
        'priority',
        filter.priority
      );

    }

    return this.http.get<PagedResult<ProjectTaskResponse>>(
      this.apiUrl, {params}
    );
  }

  createProjectTask(projectTask : ProjectTaskRequest) : Observable<string>
  {
    return this.http.post<string>(this.apiUrl,projectTask );
  }

  getProjectTaskById(taskId : string) : Observable<ProjectTaskResponse>
  {
    return this.http.get<ProjectTaskResponse>(`${this.apiUrl}/${taskId}`);
  }

   updateProjectTask(
    taskId: string,
    request: UpdateProjectTaskRequest
  ): Observable<void> {

    return this.http.put<void>(
      `${this.apiUrl}/${taskId}`,
      request
    );

  }

  deleteProjectTask(taskId : string)
  {
    return this.http.delete<void>(`${this.apiUrl}/${taskId}`);
  }

  assignProjectTask(taskId : string,
    userId : string
  )
  {
    return this.http.put<void>(`${this.apiUrl}/${taskId}/assignee`,
      {
        userId : userId
      }
    );
  } 

  unassignProjectTask(taskId : string)
  {
    return this.http.delete<void>(`${this.apiUrl}/${taskId}/assignee`)
  }
}
