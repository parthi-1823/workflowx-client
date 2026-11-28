export interface ProjectMemberResponse
{
    userId: string;
    fullName: string;
    email: string;
    role: string;
}

export interface ProjectMembersResponseList
{
    items : ProjectMemberResponse[];
    totalPages : number;
    totalRecords : number;
    pageNumber : number;
    pageSize : number;
}