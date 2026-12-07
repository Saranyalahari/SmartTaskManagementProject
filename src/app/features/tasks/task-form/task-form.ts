import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Task } from '../../../models/tasks.model';
import { taskService } from '../../../core/services/task';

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
  isEditMode = false;
  editingTaskId: number | undefined;

  // Today's date in local YYYY-MM-DD format (e.g., "2026-12-06")
  minDate: string = this.getTodayLocalString();

  private getTodayLocalString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Validator to block past dates even if typed manually
  private noPastDateValidator = (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    return control.value < this.minDate ? { pastDate: true } : null;
  };

  ngOnInit(): void {
    this.taskForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      category: ['Work'],
      priority: ['Medium'],
      status: ['To Do'],
      dueDate: [this.minDate, [Validators.required, this.noPastDateValidator]],
      estimatedDuration: [1, [Validators.min(0.5)]]
    });

    // Check if opened in Edit Mode (?id=...)
    const idParam = this.route.snapshot.queryParamMap.get('id');
    if (idParam) {
      const existingTask = this.taskService.getTaskById(Number(idParam));
      if (existingTask) {
        this.isEditMode = true;
        this.editingTaskId = existingTask.id;
        this.taskForm.patchValue({
          title: existingTask.title,
          description: existingTask.description,
          category: existingTask.category,
          priority: existingTask.priority,
          status: existingTask.status,
          dueDate: existingTask.dueDate,
          estimatedDuration: existingTask.estimatedDuration
        });
      }
    }

    // Check if pre-selecting status from Kanban (+ Add a task)
    const statusParam = this.route.snapshot.queryParamMap.get('status');
    if (statusParam && !this.isEditMode) {
      this.taskForm.patchValue({ status: statusParam });
    }
  }

  async onSubmit(): Promise<void> {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const formValues = this.taskForm.value;

    if (this.isEditMode && this.editingTaskId !== undefined) {
      const existing = this.taskService.getTaskById(this.editingTaskId);
      if (existing) {
        await this.taskService.editTask({ ...existing, ...formValues });
      }
    } else {
      await this.taskService.addTask(formValues);
    }

    this.goBack();
  }

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/dashboard']);
    }
  }
}
