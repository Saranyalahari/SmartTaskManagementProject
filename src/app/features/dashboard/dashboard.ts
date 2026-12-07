import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Task } from '../../models/tasks.model';
import { taskService } from '../../core/services/task';

interface ChartBar {
  label: string;
  count: number;
  heightPercent: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  private taskService = inject(taskService);

  chartMode: 'weekly' | 'monthly' = 'weekly';

  get tasks(): Task[] {
    return this.taskService.tasks();
  }

  // Row 1: Statistics Cards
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
    const today = this.getTodayLocalString();
    return this.tasks.filter(t => t.status !== 'Completed' && t.dueDate < today).length;
  }

  // Row 2 Right: Top 3 tasks with nearest upcoming deadlines (today or future, not completed)
  get upcomingDeadlines(): Task[] {
    const today = this.getTodayLocalString();
    return this.tasks
      .filter(t => t.status !== 'Completed' && t.dueDate >= today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3);
  }

  // Row 3 Left: Last 3 created tasks
  get recentTasks(): Task[] {
    return [...this.tasks].reverse().slice(0, 3);
  }

  // Row 3 Right: Today's Productivity Summary (Completed today vs. Total due today)
  get dueTodayTasks(): Task[] {
    const today = this.getTodayLocalString();
    return this.tasks.filter(t => t.dueDate === today);
  }

  get completedDueTodayCount(): number {
    return this.dueTodayTasks.filter(t => t.status === 'Completed').length;
  }

  get totalDueTodayCount(): number {
    return this.dueTodayTasks.length;
  }

  get todayCompletionPercentage(): number {
    return this.totalDueTodayCount === 0
      ? 0
      : Math.round((this.completedDueTodayCount / this.totalDueTodayCount) * 100);
  }

  // Row 2 Left: Weekly & Monthly Completion Chart Data
  setChartMode(mode: 'weekly' | 'monthly'): void {
    this.chartMode = mode;
  }

  get chartBars(): ChartBar[] {
    const completedTasks = this.tasks.filter(t => t.status === 'Completed');

    if (this.chartMode === 'weekly') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const counts: number[] = new Array(7).fill(0);


      // Get Monday and Sunday of the current week
      const now = new Date();
      const currentDay = now.getDay(); // 0 (Sun) - 6 (Sat)
      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59);

      completedTasks.forEach(task => {
        const compDate = task.completedAt ? new Date(task.completedAt) : new Date(task.dueDate);
        if (compDate >= monday && compDate <= sunday) {
          const dayIdx = compDate.getDay() === 0 ? 6 : compDate.getDay() - 1;
          counts[dayIdx]++;
        }
      });

      const max = Math.max(...counts, 1);
      return days.map((label, idx) => ({
        label,
        count: counts[idx],
        heightPercent: Math.round((counts[idx] / max) * 100)
      }));
    } else {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const counts = new Array(12).fill(0);
      const currentYear = new Date().getFullYear();

      completedTasks.forEach(task => {
        const compDate = task.completedAt ? new Date(task.completedAt) : new Date(task.dueDate);
        if (compDate.getFullYear() === currentYear) {
          counts[compDate.getMonth()]++;
        }
      });

      const max = Math.max(...counts, 1);
      return months.map((label, idx) => ({
        label,
        count: counts[idx],
        heightPercent: Math.round((counts[idx] / max) * 100)
      }));
    }
  }

  private getTodayLocalString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
