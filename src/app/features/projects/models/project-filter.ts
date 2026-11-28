export interface ProjectFilter 
{
    pageNumber: number;
    pageSize: number;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    projectStatus?: string;
}