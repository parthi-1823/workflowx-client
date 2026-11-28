export interface ProjectTaskResponse
{
    id: string;

    projectId: string;

    title: string;

    description: string;

    priority: string;

    status: string;

    dueDate: string | null;

    estimatedHours: number;

    actualHours: number;

    assignedUserId: string | null;
}