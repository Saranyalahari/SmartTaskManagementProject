import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Task } from '../../models/tasks.model';
import { SupabaseService } from '../../services/supabase';

@Injectable({
  providedIn: 'root'
})
export class taskService {
  private supabaseService = inject(SupabaseService);
  private tasks: Task[] = [];

  private tasksSubject = new BehaviorSubject<Task[]>([]);
  tasks$: Observable<Task[]> = this.tasksSubject.asObservable();

  constructor() {
    // Automatically fetch tasks when a user logs in, and clear when they log out
    this.supabaseService.currentUser$.subscribe((user) => {
      if (user) {
        this.loadTasks();
      } else {
        this.tasks = [];
        this.tasksSubject.next([]);
      }
    });
  }

  private mapFromDb(row: any): Task {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      priority: row.priority,
      status: row.status,
      dueDate: row.due_date,
      estimatedDuration: Number(row.estimated_duration),
      createdAt: new Date(row.created_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : null
    };
  }

  // 1. RETRIEVE ONLY CURRENT USER'S TASKS (Filtered automatically by Supabase RLS)
  async loadTasks(): Promise<void> {
    const userId = this.supabaseService.currentUserId;
    if (!userId) return;

    const { data, error } = await this.supabaseService.client
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('id', { ascending: true });

    if (error) {
      console.error('Error loading user tasks:', error.message);
      return;
    }

    this.tasks = (data || []).map(row => this.mapFromDb(row));
    this.tasksSubject.next([...this.tasks]);
  }

  getAllTasks(): Task[] {
    return [...this.tasks];
  }

  getTaskById(id: number): Task | undefined {
    return this.tasks.find(t => t.id === id);
  }

  // 2. ADD TASK LINKED TO LOGGED-IN USER
  async addTask(newTaskData: Omit<Task, 'id' | 'createdAt' | 'completedAt'>): Promise<void> {
    const userId = this.supabaseService.currentUserId;
    if (!userId) {
      console.error('Cannot add task: no user logged in.');
      return;
    }

    const payload = {
      user_id: userId,
      title: newTaskData.title,
      description: newTaskData.description,
      category: newTaskData.category,
      priority: newTaskData.priority,
      status: newTaskData.status,
      due_date: newTaskData.dueDate,
      estimated_duration: newTaskData.estimatedDuration,
      completed_at: newTaskData.status === 'Completed' ? new Date().toISOString() : null
    };

    const { data, error } = await this.supabaseService.client
      .from('tasks')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error adding task:', error.message);
      return;
    }

    if (data) {
      this.tasks.push(this.mapFromDb(data));
      this.tasksSubject.next([...this.tasks]);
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

    const { data, error } = await this.supabaseService.client
      .from('tasks')
      .update(payload)
      .eq('id', updatedTask.id)
      .select()
      .single();

    if (error) {
      console.error('Error updating task:', error.message);
      return;
    }

    if (data) {
      const idx = this.tasks.findIndex(t => t.id === updatedTask.id);
      if (idx !== -1) {
        this.tasks[idx] = this.mapFromDb(data);
        this.tasksSubject.next([...this.tasks]);
      }
    }
  }

  // 4. DELETE TASK
  async deleteTask(id: number, p0: boolean): Promise<void> {
    const { error } = await this.supabaseService.client
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting task:', error.message);
      return;
    }

    this.tasks = this.tasks.filter(t => t.id !== id);
    this.tasksSubject.next([...this.tasks]);
  }
}
