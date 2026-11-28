export interface PagedResult<T>
{
    items: T[];
    pageNumber : number;
    pageSize : number;
    totalPages : number;
    totalRecords : number;
}