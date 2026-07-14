const Task = require('../models/Task');
const Submission = require('../models/Submission');

// @desc  Get all tasks
// @route GET /api/tasks
// @access Admin
const getAllTasks = async (req, res) => {
  try {
    const tasks = await Task.find({})
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc  Get single task
// @route GET /api/tasks/:id
// @access Admin / Talent
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name");

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Admin can access everything
    if (req.user.role === "Admin") {
      return res.json(task);
    }

    // Talent can only access:
    // 1. Open tasks
    // 2. Tasks assigned to themselves
    const isOpenTask = task.status === "Open";

    const isAssignedToUser =
      task.assignedTo &&
      task.assignedTo._id.toString() === req.user._id.toString();

    if (!isOpenTask && !isAssignedToUser) {
      return res.status(403).json({
        message: "You are not authorized to view this task",
      });
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc  Create a task
// @route POST /api/tasks
// @access Admin
const createTask = async (req, res) => {
  const { title, description, status, assignedTo, dueDate } = req.body;

  try {
    const task = await Task.create({
      title,
      description,
      status,
      assignedTo: assignedTo || null,
      dueDate,
      createdBy: req.user._id,
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc  Update a task
// @route PUT /api/tasks/:id
// @access Admin
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    // including internal fields like createdBy or __v
    const {
  title,
  description,
  status,
  assignedTo,
  dueDate,
} = req.body;

task.title = title ?? task.title;
task.description = description ?? task.description;
task.status = status ?? task.status;
task.assignedTo = assignedTo ?? task.assignedTo;
task.dueDate = dueDate ?? task.dueDate;

await task.save();

const updated = await Task.findById(task._id)
  .populate('assignedTo', 'name email');

res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc  Delete a task
// @route DELETE /api/tasks/:id
// @access Admin
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Delete all submissions associated with this task
    await Submission.deleteMany({ task: task._id });

    // Delete the task
    await Task.findByIdAndDelete(task._id);

    res.json({
      message: 'Task and associated submissions deleted successfully'
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAllTasks, getTaskById, createTask, updateTask, deleteTask };
