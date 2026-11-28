export interface ProjectTaskFilter
{
    projectId: string;

    pageNumber: number;

    pageSize: number;

    search?: string;

    sortBy?: string;

    sortOrder?: string;

    status?: string;

    priority?: string;
}