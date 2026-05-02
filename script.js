// State Management
let tasks = [];
let currentFilter = 'all';

// DOM Elements
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const errorMsg = document.getElementById('errorMsg');
const taskCount = document.getElementById('taskCount');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');

// Initialize
function init() {
    loadFromLocalStorage();
    renderTasks();
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    addBtn.addEventListener('click', handleAddTask);
    
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAddTask();
        // Remove error message when typing
        if (taskInput.value.trim() !== '') {
            errorMsg.classList.remove('show');
        }
    });

    taskList.addEventListener('click', handleTaskAction);
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            // Set filter and re-render
            currentFilter = e.target.getAttribute('data-filter');
            renderTasks();
        });
    });

    clearCompletedBtn.addEventListener('click', clearCompletedTasks);
}

// Add Task
function handleAddTask() {
    const text = taskInput.value.trim();
    
    if (text === '') {
        errorMsg.classList.add('show');
        taskInput.focus();
        return;
    }

    errorMsg.classList.remove('show');

    const newTask = {
        id: Date.now().toString(),
        text: text,
        completed: false
    };

    tasks.push(newTask);
    saveToLocalStorage();
    
    // If filter is completed, switch to all to see the new task
    if (currentFilter === 'completed') {
        currentFilter = 'all';
        filterBtns.forEach(b => {
            b.classList.remove('active');
            if (b.getAttribute('data-filter') === 'all') b.classList.add('active');
        });
    }

    taskInput.value = '';
    taskInput.focus();
    renderTasks();
}

// Handle Task Actions (Delegation)
function handleTaskAction(e) {
    const item = e.target.closest('.task-item');
    if (!item) return;

    const id = item.getAttribute('data-id');

    // Toggle Complete
    if (e.target.closest('.checkbox')) {
        toggleComplete(id);
    }
    
    // Delete
    if (e.target.closest('.delete-btn')) {
        deleteTask(id, item);
    }

    // Edit
    if (e.target.closest('.edit-btn')) {
        editTask(id, item);
    }
}

// Toggle Complete Status
function toggleComplete(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    
    saveToLocalStorage();
    renderTasks();
}

// Delete Task
function deleteTask(id, element) {
    // Add deletion animation class
    element.classList.add('deleting');
    
    // Wait for animation to finish before removing from array and re-rendering
    element.addEventListener('animationend', () => {
        tasks = tasks.filter(task => task.id !== id);
        saveToLocalStorage();
        renderTasks();
    });
}

// Edit Task
function editTask(id, element) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const contentDiv = element.querySelector('.task-content');
    const originalText = task.text;

    // Check if we are already editing this to prevent double inputs
    if (contentDiv.querySelector('.edit-input')) return;

    // Create input field
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    input.value = originalText;

    // Replace text span with input
    const textSpan = contentDiv.querySelector('.task-text');
    contentDiv.replaceChild(input, textSpan);
    
    // Focus and select text
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);

    // Save on enter or blur
    const saveEdit = () => {
        const newText = input.value.trim();
        if (newText !== '' && newText !== originalText) {
            tasks = tasks.map(t => t.id === id ? { ...t, text: newText } : t);
            saveToLocalStorage();
        }
        renderTasks(); // Re-render to restore normal view
    };

    input.addEventListener('blur', saveEdit);
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            input.blur();
        }
    });
}

// Clear Completed Tasks
function clearCompletedTasks() {
    const completedTasks = tasks.filter(task => task.completed);
    if (completedTasks.length === 0) return;

    // Find and animate elements before deleting
    const elements = document.querySelectorAll('.task-item.completed');
    
    if (elements.length > 0) {
        let animationsCompleted = 0;
        
        elements.forEach(el => {
            el.classList.add('deleting');
            el.addEventListener('animationend', () => {
                animationsCompleted++;
                if (animationsCompleted === elements.length) {
                    tasks = tasks.filter(task => !task.completed);
                    saveToLocalStorage();
                    renderTasks();
                }
            });
        });
    } else {
        tasks = tasks.filter(task => !task.completed);
        saveToLocalStorage();
        renderTasks();
    }
}

// Render Tasks
function renderTasks() {
    taskList.innerHTML = '';
    
    let filteredTasks = tasks;
    
    if (currentFilter === 'pending') {
        filteredTasks = tasks.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(task => task.completed);
    }

    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.setAttribute('data-id', task.id);
        
        li.innerHTML = `
            <div class="task-content">
                <div class="checkbox">
                    <i class='bx bx-check'></i>
                </div>
                <span class="task-text">${escapeHTML(task.text)}</span>
            </div>
            <div class="task-actions">
                <button class="action-btn edit-btn" aria-label="Edit task">
                    <i class='bx bx-edit-alt'></i>
                </button>
                <button class="action-btn delete-btn" aria-label="Delete task">
                    <i class='bx bx-trash'></i>
                </button>
            </div>
        `;
        
        taskList.appendChild(li);
    });

    updateStats();
}

// Update Statistics
function updateStats() {
    const pendingCount = tasks.filter(task => !task.completed).length;
    taskCount.textContent = `${pendingCount} task${pendingCount !== 1 ? 's' : ''} left`;
    
    // Show/hide clear button
    const hasCompleted = tasks.some(task => task.completed);
    clearCompletedBtn.style.opacity = hasCompleted ? '1' : '0.5';
    clearCompletedBtn.style.pointerEvents = hasCompleted ? 'auto' : 'none';
}

// Local Storage Helpers
function saveToLocalStorage() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function loadFromLocalStorage() {
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) {
        try {
            tasks = JSON.parse(savedTasks);
        } catch (e) {
            tasks = [];
        }
    }
}

// Utility: Escape HTML to prevent XSS
function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Run app
document.addEventListener('DOMContentLoaded', init);
