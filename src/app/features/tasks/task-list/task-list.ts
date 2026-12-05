import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Task } from '../../../models/tasks.model';
import { taskService } from '../../../core/services/task';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './task-list.html',
  styleUrl: './task-list.css'
})
export class TaskList implements OnInit {
  private taskService = inject(taskService);
  private router = inject(Router);

  searchQuery = '';
  statusFilter = 'All';
  tasks: Task[] = [];

  ngOnInit(): void {
    // Automatically updates the table whenever a task is added, edited, or deleted
    this.taskService.tasks$.subscribe((updatedTasks) => {
      this.tasks = updatedTasks;
    });
  }

  get filteredTasks(): Task[] {
    return this.tasks.filter(task => {
      const matchesStatus = this.statusFilter === 'All' || task.status === this.statusFilter;
      const matchesSearch =
        task.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        task.description.toLowerCase().includes(this.searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }

  editTask(id: number | undefined): void {
    if (id === undefined) return;
    this.router.navigate(['/taskForm'], { queryParams: { id } });
  }

  deleteTask(id: number | undefined): void {
    if (id === undefined) return;
    this.taskService.deleteTask(id, true);
  }
}
