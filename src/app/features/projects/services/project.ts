import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ProjectRequest } from '../models/project-request';
import { Observable } from 'rxjs';
import { ProjectFilter } from '../models/project-filter';
import { PagedResult } from '../../../core/models/paged-result';
import { ProjectListItem } from '../models/project-list-item';
import { ProjectDetailsModel } from '../models/project-detail';
import { ProjectDashboard } from '../models/project-dashboard';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class Project {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.workFlowApiUrl}/api/Projects`;

  createProject(request : ProjectRequest) :Observable<any>
  {
    return this.http.post<any>(`${this.apiUrl}`,request);
  }

  getProjects(filter : ProjectFilter) : Observable<any>
  {
    let params = new HttpParams()
    .set('pageNumber', filter.pageNumber)
    .set('pageSize', filter.pageSize)

    if(filter.projectStatus)
    {
      params = params.set('projectStatus', filter.projectStatus);
    }
    if(filter.search)
    {
      params = params.set('search', filter.search);
    }
    if(filter.sortBy)
    {
      params = params.set('sortBy', filter.sortBy)
    }

    if(filter.sortOrder)
    {
      params = params.set('sortOrder', filter.sortOrder);
    }

    return this.http.get<PagedResult<ProjectListItem>>(this.apiUrl, {params});
  }

  getProjectById(id : string) : Observable<ProjectDetailsModel>
  {
    return this.http.get<ProjectDetailsModel>(`${this.apiUrl}/${id}`);
  }

  getProjectDashboard(projectId : string) : Observable<ProjectDashboard>
  {
    return this.http.get<ProjectDashboard>(`${this.apiUrl}/${projectId}/dashboard`);
  }
}
