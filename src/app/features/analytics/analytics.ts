import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { Task } from '../../models/tasks.model';
import { taskService } from '../../core/services/task';

Chart.register(...registerables);

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics.html',
  styleUrl: './analytics.css'
})
export class Analytics implements AfterViewInit, OnDestroy {
  private taskService = inject(taskService);

  @ViewChild('statusCanvas') statusCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendCanvas') trendCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryCanvas') categoryCanvas!: ElementRef<HTMLCanvasElement>;

  private statusChart?: Chart;
  private trendChart?: Chart;
  private categoryChart?: Chart;
  private viewReady = false;

  // Week navigation state: 0 = This Week, down to -3 = 3 Weeks Ago
  weekOffset = 0;

  constructor() {
    effect(() => {
      const currentTasks = this.taskService.tasks();
      if (this.viewReady) {
        this.renderCharts(currentTasks);
      }
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderCharts(this.taskService.tasks());
  }

  ngOnDestroy(): void {
    this.statusChart?.destroy();
    this.trendChart?.destroy();
    this.categoryChart?.destroy();
  }

  get tasks(): Task[] {
    return this.taskService.tasks();
  }

  // Label for the selected week
  get weekLabel(): string {
    if (this.weekOffset === 0) return 'This Week';
    if (this.weekOffset === -1) return 'Last Week';
    return `${Math.abs(this.weekOffset)} Weeks Ago`;
  }

  // Navigate between current week (0) and 3 previous weeks (-3)
  changeWeek(delta: number): void {
    const next = this.weekOffset + delta;
    if (next < -3 || next > 0) return;
    this.weekOffset = next;
    if (this.viewReady) {
      this.renderWeeklyTrendLine(this.taskService.tasks());
    }
  }

  // --- TIME TRACKING ANALYTICS ---
  get totalEstimatedHours(): number {
    return this.tasks.reduce((sum, t) => sum + (Number(t.estimatedDuration) || 0), 0);
  }

  get completedHours(): number {
    return this.tasks
      .filter(t => t.status === 'Completed')
      .reduce((sum, t) => sum + (Number(t.estimatedDuration) || 0), 0);
  }

  get remainingHours(): number {
    return Math.max(0, this.totalEstimatedHours - this.completedHours);
  }

  get avgHoursPerTask(): number {
    return this.tasks.length === 0
      ? 0
      : +(this.totalEstimatedHours / this.tasks.length).toFixed(1);
  }

  // --- PRODUCTIVITY INSIGHTS ---
  get insights(): { icon: string; title: string; detail: string }[] {
    const all = this.tasks;
    if (all.length === 0) {
      return [{ icon: '💡', title: 'No Data Yet', detail: 'Add tasks to unlock personalized productivity insights.' }];
    }

    const completed = all.filter(t => t.status === 'Completed');
    const completionRate = Math.round((completed.length / all.length) * 100);

    const catCounts: Record<string, number> = {};
    all.forEach(t => {
      const cat = t.category || 'Uncategorized';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    });
    const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];

    const highPriorityOpen = all.filter(t => t.priority === 'High' && t.status !== 'Completed').length;

    const onTimeCount = completed.filter(t => {
      if (!t.completedAt || !t.dueDate) return true;
      const compDateStr = new Date(t.completedAt).toISOString().split('T')[0];
      return compDateStr <= t.dueDate;
    }).length;
    const onTimeRate = completed.length === 0 ? 100 : Math.round((onTimeCount / completed.length) * 100);

    return [
      {
        icon: '🎯',
        title: `Overall Completion: ${completionRate}%`,
        detail: `You have completed ${completed.length} out of ${all.length} total tasks.`
      },
      {
        icon: '📂',
        title: `Top Focus Area: ${topCategory[0]}`,
        detail: `${topCategory[1]} task(s) belong to ${topCategory[0]}, making it your busiest category.`
      },
      {
        icon: '⏱',
        title: `On-Time Delivery: ${onTimeRate}%`,
        detail: `${onTimeCount} of ${completed.length} completed task(s) were finished on or before their due date.`
      },
      {
        icon: highPriorityOpen > 0 ? '🔥' : '✅',
        title: highPriorityOpen > 0 ? `${highPriorityOpen} High-Priority Task(s) Open` : 'Zero High-Priority Bottlenecks',
        detail: highPriorityOpen > 0
          ? 'Tackle your High-priority items first to prevent overdue backlogs.'
          : 'Great job! All high-priority tasks are currently under control.'
      }
    ];
  }

  // --- CHART.JS RENDERERS ---
  private renderCharts(tasks: Task[]): void {
    this.renderStatusDoughnut(tasks);
    this.renderWeeklyTrendLine(tasks);
    this.renderCategoryBar(tasks);
  }

  private renderStatusDoughnut(tasks: Task[]): void {
    const todo = tasks.filter(t => t.status === 'To Do').length;
    const inProgress = tasks.filter(t => t.status === 'In Progress').length;
    const completed = tasks.filter(t => t.status === 'Completed').length;

    this.statusChart?.destroy();
    this.statusChart = new Chart(this.statusCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['To Do', 'In Progress', 'Completed'],
        datasets: [{
          data: [todo, inProgress, completed],
          backgroundColor: ['#94a3b8', '#3b82f6', '#10b981'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  private renderWeeklyTrendLine(tasks: Task[]): void {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const counts = new Array(7).fill(0);

    const now = new Date();
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;

    // Calculate Monday and Sunday for the selected weekOffset (0 to -3)
    const monday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + diffToMon + this.weekOffset * 7
    );
    const sunday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + 6,
      23, 59, 59
    );

    tasks
      .filter(t => t.status === 'Completed')
      .forEach(t => {
        const comp = t.completedAt ? new Date(t.completedAt) : new Date(t.dueDate);
        if (comp >= monday && comp <= sunday) {
          const idx = comp.getDay() === 0 ? 6 : comp.getDay() - 1;
          counts[idx]++;
        }
      });

    this.trendChart?.destroy();
    this.trendChart = new Chart(this.trendCanvas.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: `Tasks Completed (${this.weekLabel})`,
          data: counts,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 } }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  private renderCategoryBar(tasks: Task[]): void {
    const categoryMap: Record<string, number> = {};
    tasks.forEach(t => {
      const cat = t.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });

    const labels = Object.keys(categoryMap);
    const values = Object.values(categoryMap);
    const palette = ['#8b5cf6', '#ec4899', '#f59e0b', '#0ea5e9', '#10b981', '#6366f1'];

    this.categoryChart?.destroy();
    this.categoryChart = new Chart(this.categoryCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Tasks per Category',
          data: values,
          backgroundColor: labels.map((_, i) => palette[i % palette.length]),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 } }
        },
        plugins: { legend: { display: false } }
      }
    });
  }
}
