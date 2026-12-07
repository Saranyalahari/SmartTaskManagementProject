import { Injectable, effect, inject, signal } from '@angular/core';
import { Task } from '../../models/tasks.model';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class taskService {
  private authService = inject(AuthService);

  // Reactive Signal: updates TaskList, Dashboard, Kanban & Calendar immediately
  readonly tasks = signal<Task[]>([]);

  constructor() {
    // Automatically loads tasks when user logs in, and clears when logged out
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.loadTasks();
      } else {
        this.tasks.set([]);
      }
    });
  }

  private mapFromDb(row: any): Task {
  return {
    id: row.user_task_id ?? row.id, // Uses per-user ID (1, 2, 3...)
    dbId: row.id,                    // Keeps actual database row ID for edit/delete
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    dueDate: row.due_date,
    estimatedDuration: Number(row.estimated_duration),
    createdAt: new Date(row.created_at),
    completedAt: row.completed_at ? new Date(row.completed_at) : null
  } as Task;
}

  // 1. RETRIEVE ALL TASKS FOR LOGGED-IN USER
  async loadTasks(): Promise<void> {
    const { data: authData } = await this.authService.supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return;

    const { data, error } = await this.authService.supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('id', { ascending: true });

    if (!error && data) {
      this.tasks.set(data.map((row: any) => this.mapFromDb(row)));
    }
  }

  getTaskById(id: number): Task | undefined {
    return this.tasks().find(t => t.id === id);
  }

  // 2. ADD TASK
 async addTask(newTaskData: Omit<Task, 'id' | 'createdAt' | 'completedAt'>): Promise<void> {
  const { data: authData } = await this.authService.supabase.auth.getUser();
  const userId = authData.user?.id;
  if (!userId) return;

  // Assigns 1 for first task, then increments based on user's existing tasks
  const nextUserTaskId = this.tasks().length > 0
    ? Math.max(...this.tasks().map(t => t.id ?? 0)) + 1
    : 1;

  const payload = {
    user_id: userId,
    user_task_id: nextUserTaskId,
    title: newTaskData.title,
    description: newTaskData.description || '',
    category: newTaskData.category || 'Work',
    priority: newTaskData.priority || 'Medium',
    status: newTaskData.status || 'To Do',
    due_date: newTaskData.dueDate,
    estimated_duration: Number(newTaskData.estimatedDuration) || 1,
    completed_at: newTaskData.status === 'Completed' ? new Date().toISOString() : null
  };

  const { data, error } = await this.authService.supabase
    .from('tasks')
    .insert([payload])
    .select()
    .single();

  if (!error && data) {
    this.tasks.update(current => [...current, this.mapFromDb(data)]);
  }
  }

  // 3. EDIT TASK
  async editTask(updatedTask: Task): Promise<void> {
    if (updatedTask.id === undefined) return;

    const existing = this.getTaskById(updatedTask.id);
    let completedAt = existing?.completedAt ? existing.completedAt.toISOString() : null;

    if (updatedTask.status === 'Completed' && !completedAt) {
      completedAt = new Date().toISOString();
    } else if (updatedTask.status !== 'Completed') {
      completedAt = null;
    }

    const payload = {
      title: updatedTask.title,
      description: updatedTask.description,
      category: updatedTask.category,
      priority: updatedTask.priority,
      status: updatedTask.status,
      due_date: updatedTask.dueDate,
      estimated_duration: updatedTask.estimatedDuration,
      completed_at: completedAt
    };

    const { data, error } = await this.authService.supabase
      .from('tasks')
      .update(payload)
      .eq('id', updatedTask.id)
      .select()
      .single();

    if (!error && data) {
      const mapped = this.mapFromDb(data);
      this.tasks.update(current =>
        current.map(t => (t.id === updatedTask.id ? mapped : t))
      );
    }
  }

  // 4. DELETE TASK
  async deleteTask(id: number): Promise<void> {
    const { error } = await this.authService.supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (!error) {
      this.tasks.update(current => current.filter(t => t.id !== id));
    }
  }
}
