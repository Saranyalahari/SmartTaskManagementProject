import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Task } from '../../../models/tasks.model';
import { taskService } from '../../../core/services/task';

export type SortField = 'none' | 'category' | 'priority' | 'dueDate' | 'createdAt' | 'completedAt';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './task-list.html',
  styleUrl: './task-list.css'
})
export class TaskList {
  private taskService = inject(taskService);
  private router = inject(Router);

  searchQuery = '';
  statusFilter = 'All';
  sortBy: SortField = 'none';
  sortAsc = true;

  // Distinct pastel background + dark text pairs for any category name
  private categoryPalette = [
    { bg: '#ede9fe', text: '#6d28d9' }, // Purple
    { bg: '#fce7f3', text: '#be185d' }, // Pink
    { bg: '#fef3c7', text: '#b45309' }, // Amber
    { bg: '#e0f2fe', text: '#0369a1' }, // Sky Blue
    { bg: '#dcfce7', text: '#15803d' }, // Emerald
    { bg: '#ffedd5', text: '#c2410c' }, // Orange
    { bg: '#f3e8ff', text: '#7e22ce' }, // Violet
    { bg: '#ccfbf1', text: '#0f766e' }, // Teal
    { bg: '#fee2e2', text: '#b91c1c' }, // Rose
    { bg: '#e0e7ff', text: '#4338ca' }  // Indigo
  ];

  private priorityRank: Record<string, number> = {
    High: 3,
    Medium: 2,
    Low: 1
  };

  // Generates a consistent, unique color for any custom category entered by the user
  getCategoryStyle(category: string): { 'background-color': string; color: string } {
    const normalized = (category || 'General').trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % this.categoryPalette.length;
    const chosen = this.categoryPalette[index];
    return {
      'background-color': chosen.bg,
      color: chosen.text
    };
  }

  toggleSortDirection(): void {
    this.sortAsc = !this.sortAsc;
  }

  // Click a table column header directly to sort by that field
  sortByColumn(field: SortField): void {
    if (this.sortBy === field) {
      this.sortAsc = !this.sortAsc;
    } else {
      this.sortBy = field;
      this.sortAsc = true;
    }
  }

  get filteredTasks(): Task[] {
    const filtered = this.taskService.tasks().filter(task => {
      const matchesStatus = this.statusFilter === 'All' || task.status === this.statusFilter;
      const matchesSearch =
        task.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (task.description || '').toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (task.category || '').toLowerCase().includes(this.searchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });

    if (this.sortBy === 'none') {
      return filtered;
    }

    const dir = this.sortAsc ? 1 : -1;

    return [...filtered].sort((a, b) => {
      switch (this.sortBy) {
        case 'category':
          return (a.category || '').localeCompare(b.category || '') * dir;

        case 'priority':
          return ((this.priorityRank[a.priority] || 0) - (this.priorityRank[b.priority] || 0)) * dir;

        case 'dueDate':
          return (a.dueDate || '').localeCompare(b.dueDate || '') * dir;

        case 'createdAt':
          return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;

        case 'completedAt': {
          const timeA = a.completedAt ? new Date(a.completedAt).getTime() : Number.MAX_SAFE_INTEGER;
          const timeB = b.completedAt ? new Date(b.completedAt).getTime() : Number.MAX_SAFE_INTEGER;
          return (timeA - timeB) * dir;
        }

        default:
          return 0;
      }
    });
  }

  editTask(id: number | undefined): void {
    if (id === undefined) return;
    this.router.navigate(['/taskForm'], { queryParams: { id } });
  }

  async deleteTask(id: number | undefined): Promise<void> {
    if (id === undefined) return;
    await this.taskService.deleteTask(id);
  }
}
