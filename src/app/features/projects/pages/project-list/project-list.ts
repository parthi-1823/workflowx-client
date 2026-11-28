import { Component, inject, OnInit, signal } from '@angular/core';
import { Project } from '../../services/project';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ProjectListItem } from '../../models/project-list-item';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-project-list',
  imports: [RouterLink, DatePipe],
  templateUrl: './project-list.html',
  styleUrl: './project-list.scss'
})
export class ProjectList implements OnInit {

  ngOnInit(): void {
    this.loadProjects();
  }
  private readonly projectService = inject(Project);

  projects = signal<ProjectListItem[]>([]);
  loading = signal<boolean>(false);
  errorMessage = signal<string>('');
  pageNumber = signal<number>(1);
  pageSize = signal<number>(10);

  totalPages = signal(0);
  totalRecords = signal(0);

  loadProjects(): void {

  this.loading.set(true);
  this.errorMessage.set('');

  this.projectService.getProjects({
    pageNumber: this.pageNumber(),
    pageSize: this.pageSize()
  })
  .subscribe({

    next: (response) => {

      console.log('Projects response:', response);

      this.projects.set(response.items);
      this.pageNumber.set(response.pageNumber);
      this.pageSize.set(response.pageSize);
      this.totalPages.set(response.totalPages);
      this.totalRecords.set(response.totalRecords);

      // Important
      this.loading.set(false);
    },

    error: (error) => {

      console.error('Failed to load projects:', error);

      this.errorMessage.set('Failed to load projects.');

      this.loading.set(false);
    }

  });
}

  nextPage() : void
  {
    if(this.pageNumber() < this.totalPages())
    {
      this.pageNumber.update(x => x+1);
      this.loadProjects();
    }
  }

  previousPage() : void
  {
    if(this.pageNumber() > 1)
    {
      this.pageNumber.update(x => x-1);
      this.loadProjects();
    }
  }
}
