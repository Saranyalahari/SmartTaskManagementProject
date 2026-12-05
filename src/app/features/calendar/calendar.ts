import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Task } from '../../models/tasks.model';
import { taskService } from '../../core/services/task';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './calendar.html',
  styleUrl: './calendar.css'
})
export class Calendar implements OnInit {
  private taskService = inject(taskService);
  private router = inject(Router);

  currentDate = new Date();
  monthYear = '';
  weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  calendarDays: (number | null)[] = [];
  allTasks: Task[] = [];

  ngOnInit(): void {
    this.taskService.tasks$.subscribe((tasks: Task[]) => {
      this.allTasks = tasks;
      this.generateCalendar();
    });
  }

  generateCalendar(): void {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    this.monthYear = this.currentDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    this.calendarDays = [
      ...Array(firstDayIndex).fill(null),
      ...Array.from({ length: totalDays }, (_, i) => i + 1)
    ];
  }

  changeMonth(offset: number): void {
    this.currentDate = new Date(
      this.currentDate.getFullYear(),
      this.currentDate.getMonth() + offset,
      1
    );
    this.generateCalendar();
  }

  // Matches tasks whose dueDate (YYYY-MM-DD) falls on the given calendar day
  getTasksForDay(day: number | null): Task[] {
    if (!day) return [];
    const year = this.currentDate.getFullYear();
    const month = String(this.currentDate.getMonth() + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    const targetDate = `${year}-${month}-${formattedDay}`;

    return this.allTasks.filter(task => task.dueDate === targetDate);
  }

  isToday(day: number | null): boolean {
    if (!day) return false;
    const today = new Date();
    return (
      day === today.getDate() &&
      this.currentDate.getMonth() === today.getMonth() &&
      this.currentDate.getFullYear() === today.getFullYear()
    );
  }

  openTask(task: Task): void {
    if (task.id !== undefined) {
      this.router.navigate(['/taskForm'], { queryParams: { id: task.id } });
    }
  }
}
