import { useEffect, useState } from 'react';
import { api } from './lib/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [path, setPath] = useState(window.location.pathname);

  // Auth state
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authMsg, setAuthMsg] = useState('');

  // Task state
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [aiText, setAiText] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = (to) => {
    window.history.pushState({}, '', to);
    setPath(to);
  };

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!token && path !== '/login') {
      navigate('/login');
    } else if (token) {
      fetchTasks();
    }
  }, [token]);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    try {
      if (isRegister) {
        await api.post('/auth/register', { email, password, name });
        setAuthMsg('Register berhasil! Silakan login.');
        setIsRegister(false);
      } else {
        const res = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.access_token);
        setToken(res.data.access_token);
        navigate('/');
      }
    } catch (err) {
      setAuthMsg(err.response?.data?.message || 'Terjadi kesalahan (cek Console/CORS).');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setTasks([]);
    navigate('/login');
  };

  const handleAiParse = async () => {
    if (!aiText.trim()) return;
    setLoading(true);
    try {
      const res = await api.post('/ai/parse', { text: aiText });
      setTitle(res.data.title || '');
      setDescription(res.data.description || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post('/tasks', { title, description });
    setTitle('');
    setDescription('');
    setAiText('');
    fetchTasks();
  };

  const handleToggle = async (task) => {
    await api.patch(`/tasks/${task.id}`, { completed: !task.completed });
    fetchTasks();
  };

  const handleDelete = async (id) => {
    await api.delete(`/tasks/${id}`);
    fetchTasks();
  };

  if (!token) {
    return (
      <div style={{ maxWidth: 400, margin: '60px auto', fontFamily: 'sans-serif', padding: 20 }}>
        <h2>{isRegister ? 'Register Task Manager' : 'Login Task Manager'}</h2>
        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {isRegister && (
            <input
              placeholder="Nama"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ padding: 8 }}
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ padding: 8 }}
          />
          <input
            type="password"
            placeholder="Password (min 6 karakter)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: 8 }}
          />
          <button type="submit" style={{ padding: 10, cursor: 'pointer' }}>
            {isRegister ? 'Register' : 'Login'}
          </button>
        </form>
        {authMsg && <p style={{ color: '#d9534f', marginTop: 10 }}>{authMsg}</p>}
        <button
          onClick={() => {
            setIsRegister(!isRegister);
            setAuthMsg('');
          }}
          style={{ marginTop: 12, background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', padding: 0 }}
        >
          {isRegister ? 'Sudah punya akun? Login' : 'Belum punya akun? Register'}
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', fontFamily: 'sans-serif', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Task Manager</h2>
        <button onClick={handleLogout} style={{ padding: '6px 12px', cursor: 'pointer' }}>
          Logout
        </button>
      </div>

      {/* Fitur AI */}
      <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 6, marginBottom: 16 }}>
        <p style={{ margin: '0 0 8px', fontWeight: 'bold' }}>Isi Otomatis dengan AI</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            placeholder="Contoh: Besok pagi kerjakan laporan modul 15"
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            style={{ flex: 1, padding: 8 }}
          />
          <button type="button" onClick={handleAiParse} disabled={loading} style={{ padding: '8px 12px', cursor: 'pointer' }}>
            {loading ? 'Loading...' : 'Parse AI'}
          </button>
        </div>
      </div>

      {/* Form Tambah Task */}
      <form onSubmit={handleAddTask} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
        <input
          placeholder="Judul task"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{ padding: 8 }}
        />
        <input
          placeholder="Deskripsi (opsional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ padding: 8 }}
        />
        <button type="submit" style={{ padding: 10, cursor: 'pointer' }}>
          Tambah Task
        </button>
      </form>

      {/* Daftar Tasks */}
      <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {tasks.map((task) => (
          <li
            key={task.id}
            style={{
              border: '1px solid #ddd',
              borderRadius: 6,
              padding: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => handleToggle(task)}
                style={{ marginRight: 8 }}
              />
              <span style={{ textDecoration: task.completed ? 'line-through' : 'none', fontWeight: 'bold' }}>
                {task.title}
              </span>
              {task.description && <p style={{ margin: '4px 0 0 24px', fontSize: 13, color: '#555' }}>{task.description}</p>}
            </div>
            <button onClick={() => handleDelete(task.id)} style={{ color: 'red', cursor: 'pointer' }}>
              Hapus
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}