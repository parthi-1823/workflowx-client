export interface ProjectTaskRequest
{
    projectId: string;
    title: string;
    description: string;
    taskPriority: string;
    dueTime: string | null;
}