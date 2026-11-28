export interface ProjectDashboard
{
    projectId : string;
    projectName : string;

    totalTasks : number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    overDueTasks: number;
    inReviewTasks: number;
    blockedTasks: number;

    completionPercentage: number;
}