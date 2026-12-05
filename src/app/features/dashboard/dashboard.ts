import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { taskService } from '../../core/services/task';
import { Task } from '../../models/tasks.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private taskService = inject(taskService);

  tasks: Task[] = [];
  showQuickAddModal = false;

  // Quick Add Form Model
  quickTask = {
    title: '',
    description: '',
    category: 'Work',
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
    status: 'To Do' as 'To Do' | 'In Progress' | 'Completed',
    dueDate: new Date().toISOString().split('T')[0],
    estimatedDuration: 1
  };

  ngOnInit(): void {
    // Subscribes to live updates from TaskService
    this.taskService.tasks$.subscribe((allTasks) => {
      this.tasks = allTasks;
    });
  }

  // Dynamic Dashboard Statistics
  get totalCount(): number {
    return this.tasks.length;
  }

  get completedCount(): number {
    return this.tasks.filter(t => t.status === 'Completed').length;
  }

  get pendingCount(): number {
    return this.tasks.filter(t => t.status !== 'Completed').length;
  }

  get overdueCount(): number {
    const today = new Date().toISOString().split('T')[0];
    return this.tasks.filter(t => t.status !== 'Completed' && t.dueDate < today).length;
  }

  get completionPercentage(): number {
    return this.totalCount === 0 ? 0 : Math.round((this.completedCount / this.totalCount) * 100);
  }

  get upcomingDeadlines(): Task[] {
    return this.tasks
      .filter(t => t.status !== 'Completed')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3);
  }

  get recentTasks(): Task[] {
    return [...this.tasks].reverse().slice(0, 3);
  }

  // Modal Controls
  openQuickAdd(): void {
    this.showQuickAddModal = true;
  }

  closeQuickAdd(): void {
    this.showQuickAddModal = false;
  }

  saveQuickTask(): void {
    if (!this.quickTask.title.trim()) return;

    // Saves to TaskService + localStorage -> updates Dashboard, TaskList, Kanban & Calendar
    this.taskService.addTask({ ...this.quickTask });

    // Reset & close modal
    this.quickTask = {
      title: '',
      description: '',
      category: 'Work',
      priority: 'Medium',
      status: 'To Do',
      dueDate: new Date().toISOString().split('T')[0],
      estimatedDuration: 1
    };
    this.closeQuickAdd();
  }
}
