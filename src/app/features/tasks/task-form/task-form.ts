import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { taskService } from '../../../core/services/task';
import { Task } from '../../../models/tasks.model';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-form.html',
  styleUrl: './task-form.css'
})
export class TaskForm implements OnInit {
  private fb = inject(FormBuilder);
  private taskService = inject(taskService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);

  taskForm!: FormGroup;
  allTasks: Task[] = [];
  isEditMode = false;
  editingTaskId: number | undefined;

  ngOnInit(): void {
    // 1. Initialize Reactive Form matching your HTML formControlNames
    this.taskForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      category: ['Work'],
      priority: ['Medium'],
      status: ['To Do'],
      dueDate: ['', Validators.required],
      estimatedDuration: [1, [Validators.min(0.5)]]
    });

    // 2. Retrieve all tasks
    this.retrieveAllTasks();

    // 3. Check if opened in Edit Mode via URL (e.g., /taskForm?id=1)
    const idParam = this.route.snapshot.queryParamMap.get('id');
    if (idParam) {
      const existingTask = this.taskService.getTaskById(Number(idParam));
      if (existingTask) {
        this.loadTaskForEdit(existingTask);
      }
    }
  }

  // Retrieve all tasks from service
  retrieveAllTasks(): void {
    this.allTasks = this.taskService.getAllTasks();
  }

  // Populate form when editing a task
  loadTaskForEdit(task: Task): void {
    this.isEditMode = true;
    this.editingTaskId = task.id;
    this.taskForm.patchValue({
      title: task.title,
      description: task.description,
      category: task.category,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate,
      estimatedDuration: task.estimatedDuration
    });
  }

  // Add new task OR save edited task
  onSubmit(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const formValues = this.taskForm.value;

    if (this.isEditMode && this.editingTaskId !== undefined) {
      const existing = this.taskService.getTaskById(this.editingTaskId);
      if (existing) {
        this.taskService.editTask({
          ...existing,
          ...formValues
        });
      }
    } else {
      // Adds task and assigns sequential ID starting from 1
      this.taskService.addTask(formValues);
    }

    this.retrieveAllTasks();
    this.router.navigate(['/taskList']);
  }

  // Delete a task and re-number IDs from 1
  deleteTask(id: number | undefined): void {
    if (id === undefined) return;
    this.taskService.deleteTask(id, true);
    this.retrieveAllTasks();
  }

  // Back / Cancel button handler
  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/dashboard']);
    }
  }
}
