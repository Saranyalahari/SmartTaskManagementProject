import { Component, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Task } from '../../models/tasks.model';
import { taskService } from '../../core/services/task';

@Component({
  selector: 'app-kanban',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './kanban.html',
  styleUrl: './kanban.css'
})
export class Kanban {
  private taskService = inject(taskService);
  private router = inject(Router);

  activeMenuTaskId: number | undefined = undefined;
  selectedPriority: 'All' | 'Low' | 'Medium' | 'High' = 'All';

  columns: { key: 'To Do' | 'In Progress' | 'Completed'; label: string }[] = [
    { key: 'To Do', label: 'To Do' },
    { key: 'In Progress', label: 'In Progress' },
    { key: 'Completed', label: 'Done' }
  ];

  // Reads directly from the reactive signal for instant column updates
  getTasksByStatus(status: 'To Do' | 'In Progress' | 'Completed'): Task[] {
    return this.taskService.tasks().filter(task => {
      const matchesStatus = task.status === status;
      const matchesPriority =
        this.selectedPriority === 'All' || task.priority === this.selectedPriority;
      return matchesStatus && matchesPriority;
    });
  }

  toggleFilter(): void {
    const order: ('All' | 'High' | 'Medium' | 'Low')[] = ['All', 'High', 'Medium', 'Low'];
    const nextIdx = (order.indexOf(this.selectedPriority) + 1) % order.length;
    this.selectedPriority = order[nextIdx];
  }

  toggleMenu(taskId: number | undefined, event: Event): void {
    event.stopPropagation();
    this.activeMenuTaskId = this.activeMenuTaskId === taskId ? undefined : taskId;
  }

  @HostListener('document:click')
  closeMenu(): void {
    this.activeMenuTaskId = undefined;
  }

  editTask(task: Task): void {
    this.activeMenuTaskId = undefined;
    if (task.id !== undefined) {
      this.router.navigate(['/taskForm'], { queryParams: { id: task.id } });
    }
  }

  async markAsDone(task: Task): Promise<void> {
    this.activeMenuTaskId = undefined;
    await this.taskService.editTask({ ...task, status: 'Completed' });
  }

  async deleteTask(id: number | undefined): Promise<void> {
    if (id === undefined) return;
    this.activeMenuTaskId = undefined;
    await this.taskService.deleteTask(id);
  }
}
