import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  CheckSquare,
  AlertTriangle,
  Clock,
  Check,
  Play,
  Plus,
  X,
  Edit3,
  Trash2,
  ArrowRight,
  Undo2,
} from 'lucide-react';
import {
  categorizeTasks,
  calculateUrgencyScore,
  getUrgencyBadge,
  getDaysOverdue,
  sortTasksByUrgency
} from '@/utils/features';
import { CategorizedTasks, Task, TaskPriority, TaskStatus } from '@/types';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';

// ── Task Form Modal ──
interface TaskFormProps {
  task?: Task | null;
  onSave: (data: Omit<Task, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
  subjects: { id: string; name: string }[];
}

function TaskForm({ task, onSave, onCancel, subjects }: TaskFormProps) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [dueDate, setDueDate] = useState(
    task?.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
  );
  const [priority, setPriority] = useState<TaskPriority>(task?.priority || 'medium');
  const [status, setStatus] = useState<TaskStatus>(task?.status || 'todo');
  const [subjectId, setSubjectId] = useState(task?.subjectId || '');

  const handleSubmit = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      dueDate: new Date(dueDate),
      priority,
      status,
      subjectId: subjectId || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl animate-in scale-in">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-900">{task ? 'Edit Task' : 'Create New Task'}</h3>
          <button onClick={onCancel} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Task Title *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Complete Math Assignment"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add details about this task..."
              rows={3}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm resize-none"
            />
          </div>

          {/* Due Date & Priority Row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as TaskPriority)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm appearance-none cursor-pointer"
              >
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
          </div>

          {/* Status (only for editing) & Subject */}
          <div className="grid grid-cols-2 gap-4">
            {task && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as TaskStatus)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm appearance-none cursor-pointer"
                >
                  <option value="todo">📋 To Do</option>
                  <option value="inprogress">🔄 In Progress</option>
                  <option value="done">✅ Done</option>
                </select>
              </div>
            )}
            <div className={task ? '' : 'col-span-2'}>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject (optional)</label>
              <select
                value={subjectId}
                onChange={e => setSubjectId(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm appearance-none cursor-pointer"
              >
                <option value="">No subject</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="gradient" onClick={handleSubmit} disabled={!title.trim()}>
            {task ? <><Check className="w-4 h-4 mr-1.5" />Save Changes</> : <><Plus className="w-4 h-4 mr-1.5" />Create Task</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Delete Confirmation Modal ──
function DeleteConfirm({ taskTitle, onConfirm, onCancel }: { taskTitle: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl animate-in scale-in p-6 text-center">
        <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Trash2 className="w-7 h-7 text-red-500" />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Task?</h3>
        <p className="text-sm text-gray-500 mb-6">
          Are you sure you want to delete &quot;{taskTitle}&quot;? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={onConfirm}>
            <Trash2 className="w-4 h-4 mr-1.5" />Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main Tasks Component ──
export function Tasks() {
  const { tasks, updateTaskStatus, addTask, deleteTask, editTask, subjects } = useApp();
  const [categories, setCategories] = useState<CategorizedTasks>(categorizeTasks(tasks));
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  // Feature 5: Auto-check every 60 seconds for overdue tasks
  useEffect(() => {
    setCategories(categorizeTasks(tasks));

    const interval = setInterval(() => {
      setCategories(categorizeTasks(tasks));
    }, 60000);

    return () => clearInterval(interval);
  }, [tasks]);

  const getSubjectName = (subjectId?: string) => {
    if (!subjectId) return null;
    const subject = subjects.find(s => s.id === subjectId);
    return subject?.name || null;
  };

  const handleCreateTask = (data: Omit<Task, 'id' | 'createdAt'>) => {
    addTask(data);
    setShowForm(false);
  };

  const handleEditTask = (data: Omit<Task, 'id' | 'createdAt'>) => {
    if (editingTask) {
      editTask(editingTask.id, data);
      setEditingTask(null);
    }
  };

  const handleDeleteConfirm = () => {
    if (deletingTask) {
      deleteTask(deletingTask.id);
      setDeletingTask(null);
    }
  };

  const TaskCard = ({ task, showOverdue = false }: { task: Task; showOverdue?: boolean }) => {
    const urgencyScore = calculateUrgencyScore(task);
    const urgencyBadge = getUrgencyBadge(urgencyScore);
    const daysOverdue = getDaysOverdue(task.dueDate);
    const subjectName = getSubjectName(task.subjectId);

    return (
      <div className={cn(
        'p-4 rounded-xl border transition-all duration-200 hover:shadow-md group',
        showOverdue ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200',
        task.status === 'done' && 'opacity-70'
      )}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={cn("font-medium text-gray-900", task.status === 'done' && 'line-through text-gray-500')}>{task.title}</h3>
              <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium text-white', urgencyBadge.color)}>
                {urgencyBadge.emoji} {urgencyBadge.label}
              </span>
            </div>

            {task.description && (
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">{task.description}</p>
            )}

            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {subjectName && (
                <Badge variant="info">{subjectName}</Badge>
              )}
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {showOverdue ? (
                  <span className="text-red-600 font-medium">
                    {daysOverdue} day{daysOverdue > 1 ? 's' : ''} overdue
                  </span>
                ) : (
                  format(new Date(task.dueDate), 'MMM dd, yyyy')
                )}
              </span>
              <Badge
                variant={task.priority === 'high' ? 'danger' : task.priority === 'medium' ? 'warning' : 'default'}
              >
                {task.priority}
              </Badge>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-1.5">
            {/* Edit & Delete — visible on hover */}
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setEditingTask(task)}
                className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                title="Edit task"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeletingTask(task)}
                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                title="Delete task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Status transition buttons */}
            {task.status === 'todo' && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => updateTaskStatus(task.id, 'inprogress')}
                className="whitespace-nowrap text-xs"
              >
                <Play className="w-3 h-3 mr-1" />
                Start
              </Button>
            )}
            {task.status === 'inprogress' && (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => updateTaskStatus(task.id, 'done')}
                  className="whitespace-nowrap text-xs"
                >
                  <Check className="w-3 h-3 mr-1" />
                  Done
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateTaskStatus(task.id, 'todo')}
                  className="whitespace-nowrap text-xs"
                >
                  <Undo2 className="w-3 h-3 mr-1" />
                  Back
                </Button>
              </>
            )}
            {task.status === 'done' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => updateTaskStatus(task.id, 'todo')}
                className="whitespace-nowrap text-xs"
              >
                <Undo2 className="w-3 h-3 mr-1" />
                Reopen
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CheckSquare className="w-7 h-7 text-[#8B1A1A]" />
            Task Manager
          </h1>
          <p className="text-gray-500 mt-1">
            Create tasks, track progress, and stay on top of deadlines with urgency scoring
          </p>
        </div>
        <Button variant="gradient" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          New Task
        </Button>
      </div>

      {/* Feature 5: Overdue Banner */}
      {categories.overdue.length > 0 && (
        <div className="bg-gradient-to-r from-red-100 to-rose-100 border border-red-300 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-red-200 rounded-xl flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="font-bold text-red-800 text-lg">
              ⚠️ {categories.overdue.length} task{categories.overdue.length > 1 ? 's are' : ' is'} overdue
            </p>
            <p className="text-sm text-red-700">Address them immediately to stay on track</p>
          </div>
        </div>
      )}

      {/* Feature 5: Overdue Section */}
      {categories.overdue.length > 0 && (
        <Card className="border-red-300">
          <CardHeader className="bg-gradient-to-r from-red-50 to-rose-50 border-b border-red-200">
            <h2 className="font-semibold text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Overdue Tasks ({categories.overdue.length})
            </h2>
          </CardHeader>
          <CardContent className="bg-red-50/30 space-y-3">
            {sortTasksByUrgency(categories.overdue).map(task => (
              <TaskCard key={task.id} task={task} showOverdue />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Kanban-style Task Sections */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* To Do */}
        <Card>
          <CardHeader className="bg-gray-50">
            <h2 className="font-semibold text-gray-800 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 bg-gray-400 rounded-full"></span>
                To Do
              </span>
              <Badge variant="default">{categories.todo.length}</Badge>
            </h2>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[600px] overflow-y-auto">
            {categories.todo.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500">No pending tasks</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="text-sm text-[#8B1A1A] hover:text-[#c0392b] font-medium flex items-center gap-1 mx-auto mt-2"
                >
                  <Plus className="w-4 h-4" /> Create one
                </button>
              </div>
            ) : (
              sortTasksByUrgency(categories.todo).map(task => (
                <TaskCard key={task.id} task={task} />
              ))
            )}
          </CardContent>
        </Card>

        {/* In Progress */}
        <Card>
          <CardHeader className="bg-blue-50">
            <h2 className="font-semibold text-blue-800 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></span>
                In Progress
              </span>
              <Badge variant="info">{categories.inProgress.length}</Badge>
            </h2>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[600px] overflow-y-auto">
            {categories.inProgress.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500">No tasks in progress</p>
                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1 justify-center">
                  Click <Play className="w-3 h-3" /> Start on a task to move it here
                </p>
              </div>
            ) : (
              sortTasksByUrgency(categories.inProgress).map(task => (
                <TaskCard key={task.id} task={task} />
              ))
            )}
          </CardContent>
        </Card>

        {/* Done */}
        <Card>
          <CardHeader className="bg-green-50">
            <h2 className="font-semibold text-green-800 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                Done
              </span>
              <Badge variant="success">{categories.done.length}</Badge>
            </h2>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[600px] overflow-y-auto">
            {categories.done.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500">No completed tasks</p>
                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1 justify-center">
                  Click <Check className="w-3 h-3" /> Done to move tasks here
                </p>
              </div>
            ) : (
              categories.done.map(task => (
                <TaskCard key={task.id} task={task} />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Task Flow Diagram */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-xl">
              <span className="w-3 h-3 bg-gray-400 rounded-full"></span>
              <span className="text-sm font-medium text-gray-700">To Do</span>
            </div>
            <ArrowRight className="w-5 h-5 text-gray-400" />
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 rounded-xl">
              <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
              <span className="text-sm font-medium text-blue-700">In Progress</span>
            </div>
            <ArrowRight className="w-5 h-5 text-gray-400" />
            <div className="flex items-center gap-2 px-4 py-2 bg-green-100 rounded-xl">
              <span className="w-3 h-3 bg-green-500 rounded-full"></span>
              <span className="text-sm font-medium text-green-700">Done</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 text-center mt-3">Tasks flow: Create → Start → Complete. Urgency score auto-updates based on due date and priority.</p>
        </CardContent>
      </Card>

      {/* Feature 4: Urgency Score Legend */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold text-gray-900">Urgency Score System</h2>
          <p className="text-sm text-gray-500">
            Tasks are automatically sorted by urgency score (due date + priority weight)
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded-full text-xs font-medium text-white bg-red-500">🔴 OVERDUE</span>
              <span className="text-xs text-gray-500">Score ≥ 20</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded-full text-xs font-medium text-white bg-red-400">🚨 Due Today</span>
              <span className="text-xs text-gray-500">Score ≥ 10</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded-full text-xs font-medium text-white bg-orange-500">🟠 Due Soon</span>
              <span className="text-xs text-gray-500">Score ≥ 7</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded-full text-xs font-medium text-white bg-yellow-500">🟡 This Week</span>
              <span className="text-xs text-gray-500">Score ≥ 4</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded-full text-xs font-medium text-white bg-green-500">🟢 On Track</span>
              <span className="text-xs text-gray-500">Score &lt; 4</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4">
            Formula: Priority Weight (High=3, Medium=2, Low=1) + Time Score (Overdue=20, Today=10, &lt;3 days=5, &lt;7 days=2)
          </p>
        </CardContent>
      </Card>

      {/* Modals */}
      {showForm && (
        <TaskForm
          subjects={subjects}
          onSave={handleCreateTask}
          onCancel={() => setShowForm(false)}
        />
      )}

      {editingTask && (
        <TaskForm
          task={editingTask}
          subjects={subjects}
          onSave={handleEditTask}
          onCancel={() => setEditingTask(null)}
        />
      )}

      {deletingTask && (
        <DeleteConfirm
          taskTitle={deletingTask.title}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeletingTask(null)}
        />
      )}
    </div>
  );
}
