export interface Task {
  id: number | undefined;
  title: string;
  description: string;
  category: string;

  priority: 'Low' | 'Medium' | 'High';

  status: 'To Do' | 'In Progress' | 'Completed';

  dueDate: string;
  estimatedDuration: number;

  createdAt: Date;
  completedAt?: Date | null;
}