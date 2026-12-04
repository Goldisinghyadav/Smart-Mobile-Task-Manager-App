/**
 * REST API Service (Axios + JSONPlaceholder)
 *
 * Demonstrates real HTTP CRUD operations (GET, POST, PATCH, DELETE) separated
 * cleanly from UI components.
 *
 * IMPORTANT NOTE FOR INTERVIEWS:
 * JSONPlaceholder is a public fake/demo REST API. It accepts POST/PATCH/DELETE
 * requests and returns realistic HTTP responses, but it does NOT persist
 * changes on its server. Therefore, TaskFlow treats AsyncStorage as the source
 * of truth for user data while demonstrating real network requests & error
 * handling against JSONPlaceholder.
 */

import axios from 'axios';
import { API_CONFIG, CATEGORIES, PRIORITIES, TASK_STATUSES } from '../constants/taskConstants.js';
import { getOffsetDateISO } from '../utils/dateUtils.js';

const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Normalizes Axios errors into user-friendly messages.
 */
function normalizeApiError(error, fallbackMessage) {
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Working in offline mode with local storage.';
  }
  if (!error.response) {
    return 'No internet connection or server unreachable. Using local storage.';
  }
  return `${fallbackMessage} (HTTP ${error.response.status})`;
}

/**
 * Maps a JSONPlaceholder todo item into TaskFlow's richer task model.
 */
function mapRemoteTodoToTask(todo, index) {
  const category = CATEGORIES[index % CATEGORIES.length].id;
  const priority = PRIORITIES[index % PRIORITIES.length].id;
  const dueOffset = index === 0 ? -1 : index % 4; // Include 1 overdue, today, and upcoming

  return {
    id: `api-${todo.id}`,
    remoteId: todo.id,
    title: capitalizeFirst(todo.title),
    description: `Synced sample task #${todo.id} from JSONPlaceholder REST API.`,
    dueDate: getOffsetDateISO(dueOffset),
    priority,
    category,
    status: todo.completed ? TASK_STATUSES.COMPLETED : TASK_STATUSES.PENDING,
    source: 'api',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function capitalizeFirst(str = '') {
  if (!str) return 'Untitled Task';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export const apiService = {
  /**
   * GET /todos?_limit=8
   * Fetches sample tasks and handles empty or malformed responses.
   */
  async fetchSampleTasks(limit = API_CONFIG.SAMPLE_LIMIT) {
    try {
      const response = await apiClient.get('/todos', {
        params: { _limit: limit },
      });

      if (!Array.isArray(response.data) || response.data.length === 0) {
        return {
          tasks: [],
          isEmpty: true,
          message: 'API returned an empty task list.',
        };
      }

      const mappedTasks = response.data.map(mapRemoteTodoToTask);
      return {
        tasks: mappedTasks,
        isEmpty: false,
        message: `Fetched ${mappedTasks.length} sample tasks from JSONPlaceholder.`,
      };
    } catch (error) {
      throw new Error(normalizeApiError(error, 'Failed to fetch tasks from API'));
    }
  },

  /**
   * POST /todos
   * Demonstrates creating a task via REST API.
   */
  async createRemoteTask(task) {
    try {
      const response = await apiClient.post('/todos', {
        title: task.title,
        completed: task.status === TASK_STATUSES.COMPLETED,
        userId: 1,
      });

      return {
        synced: true,
        remoteId: response.data?.id || null,
        status: response.status,
        note: 'Server acknowledged POST (demo API does not persist permanently).',
      };
    } catch (error) {
      return {
        synced: false,
        error: normalizeApiError(error, 'Could not sync new task to server'),
      };
    }
  },

  /**
   * PATCH /todos/:id
   * Demonstrates updating a task via REST API.
   */
  async updateRemoteTask(task) {
    const targetId = task.remoteId || 1;
    try {
      const response = await apiClient.patch(`/todos/${targetId}`, {
        title: task.title,
        completed: task.status === TASK_STATUSES.COMPLETED,
      });

      return {
        synced: true,
        remoteId: response.data?.id || targetId,
        status: response.status,
        note: 'Server acknowledged PATCH (demo API does not persist permanently).',
      };
    } catch (error) {
      return {
        synced: false,
        error: normalizeApiError(error, 'Could not sync task update to server'),
      };
    }
  },

  /**
   * DELETE /todos/:id
   * Demonstrates deleting a task via REST API.
   */
  async deleteRemoteTask(task) {
    const targetId = task.remoteId || 1;
    try {
      const response = await apiClient.delete(`/todos/${targetId}`);
      return {
        synced: true,
        status: response.status,
        note: 'Server acknowledged DELETE (demo API does not persist permanently).',
      };
    } catch (error) {
      return {
        synced: false,
        error: normalizeApiError(error, 'Could not sync deletion to server'),
      };
    }
  },
};
