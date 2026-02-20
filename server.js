const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Kết nối MongoDB
mongoose.connect('mongodb://localhost:27017/todo_list');

// MODELS 
const UserSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['admin', 'normal'], default: 'normal' }
});

const TaskSchema = new mongoose.Schema({
  title: String,
  description: String,
  createdAt: { type: Date, default: Date.now },
  users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  doneBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  done: { type: Boolean, default: false },
  doneAt: Date
});

const User = mongoose.model('User', UserSchema);
const Task = mongoose.model('Task', TaskSchema);

// LEVEL 1
// Lấy hết tất cả các task
app.get('/tasks', async (req, res) => {
  const tasks = await Task.find().populate('users');
  res.json(tasks);
});

// Xuất các task trong ngày hiện tại 
app.get('/tasks/today', async (req, res) => {
  const start = new Date(); start.setHours(0,0,0,0);
  const end = new Date(); end.setHours(23,59,59,999);
  const tasks = await Task.find({ createdAt: { $gte: start, $lte: end } });
  res.json(tasks);
});

// Xuất các task chưa hoàn thành
app.get('/tasks/pending', async (req, res) => {
  const tasks = await Task.find({ done: false });
  res.json(tasks);
});

// Xuất các task với những user có họ là 'nguyễn'
app.get('/tasks/nguyen', async (req, res) => {
  const users = await User.find({ username: /nguyen/i });
  const tasks = await Task.find({ users: { $in: users.map(u => u._id) } });
  res.json(tasks);
});

// Lấy task theo tên user (đặt sau cùng)
app.get('/tasks/:username', async (req, res) => {
  const user = await User.findOne({ username: req.params.username });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const tasks = await Task.find({ users: user._id });
  res.json(tasks);
});

// LEVEL 2
app.set('view engine', 'ejs');
app.set('views', __dirname);

app.get('/', async (req, res) => {
  const tasks = await Task.find();
  const doneCount = tasks.filter(t => t.done).length;
  const progress = tasks.length ? (doneCount / tasks.length * 100).toFixed(0) : 0;
  res.render('views', { tasks, progress });
});

app.post('/addTask', async (req, res) => {
  await Task.create({ title: req.body.title });
  res.redirect('/');
});

app.get('/done/:id', async (req, res) => {
  await Task.findByIdAndUpdate(req.params.id, { done: true, doneAt: new Date() });
  res.redirect('/');
});

app.get('/delete/:id', async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  res.redirect('/');
});

// SERVER 
app.listen(2005, () => console.log('Server chạy tại http://localhost:2005'));
