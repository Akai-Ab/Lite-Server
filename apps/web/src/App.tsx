import React, { useState, useEffect, useCallback, useRef, DragEvent } from 'react';

const API = '';

interface User {
  id: string;
  username: string;
  email?: string;
  role: string;
}

interface FileItem {
  name: string;
  type: 'file' | 'directory';
  size: number;
  modified_at: string;
  virtual_path: string;
}

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let s = bytes;
  while (s >= 1024 && i < units.length - 1) {
    s /= 1024;
    i++;
  }
  return `${s.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function getFileIcon(item: FileItem): string {
  if (item.type === 'directory') return '\u{1F4C1}';
  const ext = item.name.split('.').pop()?.toLowerCase() || '';
  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'].includes(ext)) return '\u{1F5BC}';
  if (['mp4', 'webm', 'mkv', 'avi', 'mov', 'wmv'].includes(ext)) return '\u{1F3AC}';
  if (['mp3', 'wav', 'ogg', 'flac', 'aac'].includes(ext)) return '\u{1F3B5}';
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) return '\u{1F4E6}';
  if (['pdf'].includes(ext)) return '\u{1F4D5}';
  if (['doc', 'docx'].includes(ext)) return '\u{1F4DD}';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return '\u{1F4CA}';
  if (['ppt', 'pptx'].includes(ext)) return '\u{1F4CA}';
  if (['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'rb', 'go', 'rs', 'swift', 'kt'].includes(ext)) return '\u{1F4BB}';
  if (['html', 'css', 'scss', 'less'].includes(ext)) return '\u{1F310}';
  if (['json', 'xml', 'yaml', 'yml', 'toml'].includes(ext)) return '\u{2699}';
  if (['md', 'txt', 'log'].includes(ext)) return '\u{1F4C4}';
  return '\u{1F4C4}';
}

function getFileCategory(file: FileItem): string {
  if (file.type === 'directory') return 'Folders';
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'].includes(ext)) return 'Images';
  if (['mp4', 'webm', 'mkv', 'avi', 'mov', 'wmv'].includes(ext)) return 'Videos';
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) return 'Archive';
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'md', 'txt'].includes(ext)) return 'Documents';
  return 'All';
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('ar-web-token') || '');
  const [user, setUser] = useState<User | null>(() => {
    const u = localStorage.getItem('ar-web-user');
    return u ? JSON.parse(u) : null;
  });
  const [theme, setTheme] = useState(localStorage.getItem('ar-theme') || 'light');
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev.slice(-4), { id, type, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ar-theme', theme);
  }, [theme]);

  const saveAuth = (t: string, u: User) => {
    setToken(t);
    setUser(u);
    localStorage.setItem('ar-web-token', t);
    localStorage.setItem('ar-web-user', JSON.stringify(u));
  };

  const clearAuth = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('ar-web-token');
    localStorage.removeItem('ar-web-user');
  };

  if (!token || !user) {
    return (
      <>
        <LoginPage saveAuth={saveAuth} addToast={addToast} />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  return (
    <div className="lite-app">
      <Header
        user={user}
        theme={theme}
        setTheme={setTheme}
        clearAuth={clearAuth}
        addToast={addToast}
      />
      <MainApp token={token} user={user} addToast={addToast} clearAuth={clearAuth} />
      <ToastContainer toasts={toasts} />
    </div>
  );
}

function ToastContainer({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="lite-toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`lite-toast lite-toast-${t.type}`}>{t.message}</div>
      ))}
    </div>
  );
}

function LoginPage({ saveAuth, addToast }: { saveAuth: (t: string, u: User) => void; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const login = async () => {
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!json.success) {
        addToast('error', json.error?.message || 'Login failed');
        return;
      }
      saveAuth(json.data.token, json.data.user);
      addToast('success', 'Welcome back!');
    } catch {
      addToast('error', 'Network error');
    }
  };

  return (
    <div className="lite-login-page">
      <div className="lite-login-box">
        <div className="lite-login-title">Lite-Server</div>
        <div className="lite-login-sub">Self-hosted file management</div>
        <div className="lite-form-group">
          <label className="lite-form-label">Username</label>
          <input className="lite-form-input" value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} autoFocus />
        </div>
        <div className="lite-form-group">
          <label className="lite-form-label">Password</label>
          <input className="lite-form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} />
        </div>
        <button className="lite-btn lite-btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={login}>Sign In</button>
      </div>
    </div>
  );
}

function Header({ user, theme, setTheme, clearAuth, addToast }: {
  user: User;
  theme: string;
  setTheme: (t: string) => void;
  clearAuth: () => void;
  addToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  return (
    <header className="lite-header">
      <div className="lite-header-left">
        <span className="lite-logo">Lite-Server</span>
      </div>
      <div className="lite-header-right">
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{user.username}</span>
        <button className="lite-btn-icon" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} title="Toggle theme">
          {theme === 'light' ? '\u{1F319}' : '\u{2600}'}
        </button>
        <button className="lite-btn lite-btn-sm" onClick={() => { clearAuth(); addToast('info', 'Logged out'); }}>Logout</button>
      </div>
    </header>
  );
}

function MainApp({ token, user, addToast, clearAuth }: {
  token: string;
  user: User;
  addToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  clearAuth: () => void;
}) {
  const [view, setView] = useState<'files' | 'admin'>('files');
  return (
    <div className="lite-main">
      <Sidebar view={view} setView={setView} user={user} />
      <div className="lite-content">
        {view === 'files' ? (
          <FileExplorer token={token} addToast={addToast} clearAuth={clearAuth} />
        ) : (
          <AdminPanel token={token} addToast={addToast} />
        )}
      </div>
    </div>
  );
}

function Sidebar({ view, setView, user }: { view: string; setView: (v: 'files' | 'admin') => void; user: User }) {
  return (
    <div className="lite-sidebar">
      <div className="lite-sidebar-title">Navigation</div>
      <button className={`lite-sidebar-item ${view === 'files' ? 'active' : ''}`} onClick={() => setView('files')}>
        <span>{'\u{1F4C2}'}</span> Files
      </button>
      {user.role === 'admin' && (
        <button className={`lite-sidebar-item ${view === 'admin' ? 'active' : ''}`} onClick={() => setView('admin')}>
          <span>{'\u{2699}'}</span> Admin Console
        </button>
      )}
    </div>
  );
}

function FileExplorer({ token, addToast, clearAuth }: {
  token: string;
  addToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  clearAuth: () => void;
}) {
  const [currentPath, setCurrentPath] = useState('/');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [clipboard, setClipboard] = useState<{ sources: string[]; action: 'cut' | 'copy' } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [modal, setModal] = useState<{
    type: 'mkdir' | 'rename' | 'share' | 'preview' | 'editor' | '';
    data?: Record<string, unknown>;
  }>({ type: '' });

  const headers = useRef({ Authorization: `Bearer ${token}` });

  const loadFiles = useCallback(async (dir?: string) => {
    setLoading(true);
    try {
      const p = dir ?? currentPath;
      const res = await fetch(`${API}/api/files?path=${encodeURIComponent(p)}`, { headers: headers.current });
      if (res.status === 401) { clearAuth(); return; }
      const json = await res.json();
      if (json.success) setFiles(json.data as FileItem[]);
      else addToast('error', json.error?.message || 'Failed to load files');
    } catch {
      addToast('error', 'Network error');
    } finally {
      setLoading(false);
    }
  }, [currentPath, addToast, clearAuth]);

  useEffect(() => { loadFiles(currentPath); }, [currentPath]);

  useEffect(() => {
    if (searchQuery && showSearch) {
      const timer = setTimeout(async () => {
        try {
          const res = await fetch(`${API}/api/files/search?q=${encodeURIComponent(searchQuery)}&path=${encodeURIComponent(currentPath)}`, { headers: headers.current });
          const json = await res.json();
          if (json.success) setFiles(json.data as FileItem[]);
        } catch { /* ignore */ }
      }, 300);
      return () => clearTimeout(timer);
    } else if (!searchQuery) {
      loadFiles(currentPath);
    }
  }, [searchQuery, showSearch, currentPath]);

  const navigate = (dirPath: string) => {
    setCurrentPath(dirPath);
    setSelected(new Set());
    setShowSearch(false);
    setSearchQuery('');
  };

  const breadcrumbs = currentPath.split('/').filter(Boolean);

  const filtered = files.filter(f => {
    if (category === 'All') return true;
    return getFileCategory(f) === category;
  });

  const toggleSelect = (path: string) => {
    const next = new Set(selected);
    if (next.has(path)) next.delete(path); else next.add(path);
    setSelected(next);
  };

  const selectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(f => f.virtual_path)));
  };

  const apiCall = async (method: string, url: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: { ...headers.current, 'Content-Type': body ? 'application/json' : '' } as Record<string, string>,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!json.success) {
      addToast('error', json.error?.message || 'Operation failed');
      return null;
    }
    return json.data;
  };

  const handleDownload = (filePath: string, isDir: boolean) => {
    const url = isDir
      ? `${API}/api/files/download-zip?path=${encodeURIComponent(filePath)}`
      : `${API}/api/files/download?path=${encodeURIComponent(filePath)}`;
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', '');
    headers.current.Authorization = `Bearer ${token}`;
    fetch(url, { headers: headers.current })
      .then(r => r.blob())
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob);
        a.href = blobUrl;
        a.click();
        URL.revokeObjectURL(blobUrl);
      })
      .catch(() => addToast('error', 'Download failed'));
  };

  const handleBulkDelete = async () => {
    const paths = Array.from(selected);
    const data = await apiCall('DELETE', `${API}/api/files/bulk`, { paths });
    if (data) {
      addToast('success', 'Items moved to trash');
      setSelected(new Set());
      loadFiles(currentPath);
    }
  };

  const handleCreateFolder = async (name: string) => {
    const fullPath = currentPath.endsWith('/') ? `${currentPath}${name}` : `${currentPath}/${name}`;
    const data = await apiCall('POST', `${API}/api/files/mkdir`, { path: fullPath });
    if (data) {
      addToast('success', 'Folder created');
      loadFiles(currentPath);
    }
    setModal({ type: '' });
  };

  const handleRename = async (oldPath: string, newName: string) => {
    const parts = oldPath.split('/');
    parts[parts.length - 1] = newName;
    const newPath = parts.join('/');
    const data = await apiCall('POST', `${API}/api/files/rename`, { oldPath, newPath });
    if (data) {
      addToast('success', 'Renamed');
      loadFiles(currentPath);
    }
    setModal({ type: '' });
  };

  const handleCopy = () => {
    setClipboard({ sources: Array.from(selected), action: 'copy' });
    addToast('info', `${selected.size} item(s) copied to clipboard`);
  };

  const handleCut = () => {
    setClipboard({ sources: Array.from(selected), action: 'cut' });
    addToast('info', `${selected.size} item(s) cut to clipboard`);
  };

  const handlePaste = async () => {
    if (!clipboard) return;
    if (clipboard.action === 'copy') {
      await apiCall('POST', `${API}/api/files/copy`, { sources: clipboard.sources, destination: currentPath });
    } else {
      await apiCall('POST', `${API}/api/files/move`, { sources: clipboard.sources, destination: currentPath });
    }
    addToast('success', 'Done');
    setClipboard(null);
    loadFiles(currentPath);
  };

  const handleCreateShare = async (filePath: string, password?: string, expiresAt?: string, maxDownloads?: number) => {
    const data = await apiCall('POST', `${API}/api/shares`, {
      virtual_path: filePath, password, expires_at: expiresAt, max_downloads: maxDownloads,
    });
    if (data) {
      const shareUrl = `${window.location.origin}/api/public/shares/${data.token}/download`;
      await navigator.clipboard.writeText(shareUrl);
      addToast('success', 'Share link copied to clipboard!');
    }
    setModal({ type: '' });
  };

  const handleFileUpload = async (fileList: FileList) => {
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const formData = new FormData();
      formData.append('file', file);
      setUploadProgress(0);
      try {
        const res = await fetch(`${API}/api/files/upload?path=${encodeURIComponent(currentPath)}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const json = await res.json();
        if (json.success) {
          setUploadProgress(100);
          addToast('success', `${file.name} uploaded`);
        } else {
          addToast('error', json.error?.message || 'Upload failed');
        }
      } catch {
        addToast('error', 'Upload failed');
      }
    }
    loadFiles(currentPath);
    setUploadProgress(0);
  };

  const isImage = (name: string) => /\.(jpg|jpeg|png|gif|svg|webp|bmp|ico)$/i.test(name);
  const isVideo = (name: string) => /\.(mp4|webm|mkv|avi|mov|wmv)$/i.test(name);
  const isText = (name: string) => /\.(txt|md|json|js|ts|jsx|tsx|py|java|c|cpp|h|cs|rb|go|rs|swift|kt|html|css|scss|less|xml|yaml|yml|toml|log|sh|bash|zsh|env|cfg|ini|conf|sql)$/i.test(name);

  const handleFileClick = (file: FileItem) => {
    if (file.type === 'directory') {
      navigate(file.virtual_path);
    } else if (isImage(file.name) || isVideo(file.name)) {
      setModal({ type: 'preview', data: { path: file.virtual_path, name: file.name, isVideo: isVideo(file.name) } });
    } else if (isText(file.name)) {
      setModal({ type: 'editor', data: { path: file.virtual_path, name: file.name } });
    } else {
      handleDownload(file.virtual_path, false);
    }
  };

  const onDrop = useCallback(async (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      await handleFileUpload(e.dataTransfer.files);
    }
  }, [currentPath, token]);

  return (
    <>
      <div className="lite-toolbar">
        <button className="lite-btn lite-btn-sm" onClick={() => { setSelected(new Set()); loadFiles(currentPath); }}>
          {'\u{1F504}'} Refresh
        </button>
        <button className="lite-btn lite-btn-sm lite-btn-primary" onClick={() => setModal({ type: 'mkdir' })}>
          {'\u{1F4C1}'}+ New Folder
        </button>
        <label className="lite-btn lite-btn-sm" style={{ cursor: 'pointer' }}>
          {'\u{2B07}'} Upload
          <input type="file" multiple style={{ display: 'none' }} onChange={e => e.target.files && handleFileUpload(e.target.files)} />
        </label>
        <label className="lite-btn lite-btn-sm" style={{ cursor: 'pointer' }}>
          {'\u{1F4C2}'} Upload Folder
          <input type="file" {...({ webkitdirectory: '' } as Record<string, string>)} multiple style={{ display: 'none' }} onChange={e => e.target.files && handleFileUpload(e.target.files)} />
        </label>
        {selected.size > 0 && (
          <>
            <span className="lite-toolbar-separator" />
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{selected.size} selected</span>
            <button className="lite-btn lite-btn-sm" onClick={() => {
              const item = files.find(f => f.virtual_path === Array.from(selected)[0]);
              if (item) handleDownload(item.virtual_path, item.type === 'directory');
              else Array.from(selected).forEach(s => {
                const f = files.find(x => x.virtual_path === s);
                if (f) handleDownload(f.virtual_path, f.type === 'directory');
              });
            }}>{'\u{2B07}'} Download</button>
            <button className="lite-btn lite-btn-sm" onClick={handleCopy}>{'\u{1F4CB}'} Copy</button>
            <button className="lite-btn lite-btn-sm" onClick={handleCut}>{'\u{2702}'} Cut</button>
            <button className="lite-btn lite-btn-sm" onClick={handleBulkDelete}>{'\u{1F5D1}'} Delete</button>
            {selected.size === 1 && (
              <>
                <button className="lite-btn lite-btn-sm" onClick={() => {
                  const p = Array.from(selected)[0];
                  const nm = p.split('/').pop() || '';
                  setModal({ type: 'rename', data: { oldPath: p, name: nm } });
                }}>{'\u{270F}'} Rename</button>
                <button className="lite-btn lite-btn-sm" onClick={() => setModal({ type: 'share', data: { path: Array.from(selected)[0] } })}>
                  {'\u{1F517}'} Share
                </button>
              </>
            )}
          </>
        )}
        {clipboard && (
          <>
            <span className="lite-toolbar-separator" />
            <button className="lite-btn lite-btn-sm lite-btn-primary" onClick={handlePaste}>
              {'\u{1F4CB}'} Paste ({clipboard.sources.length} items)
            </button>
          </>
        )}
        <div style={{ flex: 1 }} />
        <button className="lite-btn lite-btn-sm" onClick={() => setShowSearch(!showSearch)}>{'\u{1F50D}'}</button>
        <button className={`lite-btn lite-btn-sm ${viewMode === 'grid' ? 'lite-btn-primary' : ''}`} onClick={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}>
          {viewMode === 'list' ? '\u{25A6}' : '\u{2630}'}
        </button>
      </div>

      <div className="lite-breadcrumb">
        <button className="lite-breadcrumb-item" onClick={() => navigate('/')}>{'\u{1F3E0}'} Home</button>
        {breadcrumbs.map((name, i) => {
          const fullPath = '/' + breadcrumbs.slice(0, i + 1).join('/');
          return (
            <React.Fragment key={fullPath}>
              <span className="lite-breadcrumb-sep">/</span>
              <button className="lite-breadcrumb-item" onClick={() => navigate(fullPath)}>{name}</button>
            </React.Fragment>
          );
        })}
      </div>

      {showSearch && (
        <div className="lite-search-bar">
          <input
            className="lite-search-input"
            placeholder="Search files..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 4 }}>
            {['All', 'Images', 'Videos', 'Archive', 'Folders', 'Documents'].map(cat => (
              <button
                key={cat}
                className={`lite-btn lite-btn-sm ${category === cat ? 'lite-btn-primary' : ''}`}
                onClick={() => setCategory(cat)}
              >{cat}</button>
            ))}
          </div>
        </div>
      )}

      <div
        className="lite-files-area"
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
      >
        {isDragging && (
          <div className="lite-upload-overlay">
            <div className="lite-upload-text">Drop files here to upload</div>
          </div>
        )}
        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="lite-upload-progress">
            <div className="lite-upload-progress-bar" style={{ width: `${uploadProgress}%` }} />
          </div>
        )}
        {loading ? (
          <div className="lite-empty">
            <div className="lite-empty-text">Loading...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="lite-empty">
            <div className="lite-empty-icon">{'\u{1F4C2}'}</div>
            <div className="lite-empty-text">This folder is empty</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>Drop files or use the upload button</div>
          </div>
        ) : viewMode === 'list' ? (
          <div className="lite-file-list">
            <div className="lite-file-row lite-file-row-header">
              <span>
                <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={selectAll} />
              </span>
              <span>Name</span>
              <span>Size</span>
              <span>Modified</span>
            </div>
            {filtered.map(f => (
              <div key={f.virtual_path} className={`lite-file-row ${selected.has(f.virtual_path) ? 'selected' : ''}`}>
                <span>
                  <input type="checkbox" checked={selected.has(f.virtual_path)} onChange={() => toggleSelect(f.virtual_path)} />
                </span>
                <span className="lite-file-name" onDoubleClick={() => handleFileClick(f)} onClick={() => toggleSelect(f.virtual_path)}>
                  <span className="lite-file-icon">{getFileIcon(f)}</span>
                  <span>{f.name}</span>
                </span>
                <span className="lite-file-size">{f.type === 'directory' ? '--' : formatSize(f.size)}</span>
                <span className="lite-file-date">{formatDate(f.modified_at)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="lite-grid-view">
            {filtered.map(f => (
              <div key={f.virtual_path} className={`lite-grid-item ${selected.has(f.virtual_path) ? 'selected' : ''}`}
                   onClick={() => toggleSelect(f.virtual_path)} onDoubleClick={() => handleFileClick(f)}>
                <div className="lite-grid-icon">{getFileIcon(f)}</div>
                <div className="lite-grid-name">{f.name}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal.type === 'mkdir' && (
        <MkdirModal
          onConfirm={handleCreateFolder}
          onCancel={() => setModal({ type: '' })}
        />
      )}
      {modal.type === 'rename' && (
        <RenameModal
          name={(modal.data as Record<string, string>)?.name || ''}
          onConfirm={(newName) => handleRename((modal.data as Record<string, string>)?.oldPath || '', newName)}
          onCancel={() => setModal({ type: '' })}
        />
      )}
      {modal.type === 'share' && (
        <ShareModal
          path={(modal.data as Record<string, string>)?.path || ''}
          onConfirm={handleCreateShare}
          onCancel={() => setModal({ type: '' })}
        />
      )}
      {modal.type === 'preview' && (
        <PreviewModal
          path={(modal.data as Record<string, string>)?.path || ''}
          name={(modal.data as Record<string, string>)?.name || ''}
          isVideo={(modal.data as Record<string, boolean>)?.isVideo || false}
          token={token}
          onClose={() => setModal({ type: '' })}
        />
      )}
      {modal.type === 'editor' && (
        <TextEditorModal
          path={(modal.data as Record<string, string>)?.path || ''}
          name={(modal.data as Record<string, string>)?.name || ''}
          token={token}
          addToast={addToast}
          onClose={() => { setModal({ type: '' }); loadFiles(currentPath); }}
        />
      )}
    </>
  );
}

function MkdirModal({ onConfirm, onCancel }: { onConfirm: (name: string) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  return (
    <div className="lite-modal-overlay" onClick={onCancel}>
      <div className="lite-modal" onClick={e => e.stopPropagation()}>
        <div className="lite-modal-header">New Folder</div>
        <div className="lite-modal-body">
          <div className="lite-form-group">
            <label className="lite-form-label">Folder Name</label>
            <input className="lite-form-input" value={name} onChange={e => setName(e.target.value)} autoFocus onKeyDown={e => e.key === 'Enter' && name && onConfirm(name)} />
          </div>
        </div>
        <div className="lite-modal-footer">
          <button className="lite-btn" onClick={onCancel}>Cancel</button>
          <button className="lite-btn lite-btn-primary" onClick={() => name && onConfirm(name)} disabled={!name}>Create</button>
        </div>
      </div>
    </div>
  );
}

function RenameModal({ name, onConfirm, onCancel }: { name: string; onConfirm: (newName: string) => void; onCancel: () => void }) {
  const [newName, setNewName] = useState(name);
  return (
    <div className="lite-modal-overlay" onClick={onCancel}>
      <div className="lite-modal" onClick={e => e.stopPropagation()}>
        <div className="lite-modal-header">Rename</div>
        <div className="lite-modal-body">
          <div className="lite-form-group">
            <label className="lite-form-label">New Name</label>
            <input className="lite-form-input" value={newName} onChange={e => setNewName(e.target.value)} autoFocus onKeyDown={e => e.key === 'Enter' && newName && onConfirm(newName)} />
          </div>
        </div>
        <div className="lite-modal-footer">
          <button className="lite-btn" onClick={onCancel}>Cancel</button>
          <button className="lite-btn lite-btn-primary" onClick={() => newName && onConfirm(newName)} disabled={!newName}>Rename</button>
        </div>
      </div>
    </div>
  );
}

function ShareModal({ path, onConfirm, onCancel }: { path: string; onConfirm: (path: string, password?: string, expiresAt?: string, maxDownloads?: number) => void; onCancel: () => void }) {
  const [password, setPassword] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [maxDownloads, setMaxDownloads] = useState('');
  return (
    <div className="lite-modal-overlay" onClick={onCancel}>
      <div className="lite-modal" onClick={e => e.stopPropagation()}>
        <div className="lite-modal-header">Create Share Link</div>
        <div className="lite-modal-body">
          <div className="lite-form-group">
            <label className="lite-form-label">File</label>
            <div style={{ fontSize: 13, padding: '8px 0', wordBreak: 'break-all' }}>{path}</div>
          </div>
          <div className="lite-form-group">
            <label className="lite-form-label">Password (optional)</label>
            <input className="lite-form-input" type="text" value={password} onChange={e => setPassword(e.target.value)} placeholder="Leave empty for no password" />
          </div>
          <div className="lite-form-group">
            <label className="lite-form-label">Expires At (optional)</label>
            <input className="lite-form-input" type="datetime-local" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
          </div>
          <div className="lite-form-group">
            <label className="lite-form-label">Max Downloads (optional)</label>
            <input className="lite-form-input" type="number" value={maxDownloads} onChange={e => setMaxDownloads(e.target.value)} placeholder="Unlimited" />
          </div>
        </div>
        <div className="lite-modal-footer">
          <button className="lite-btn" onClick={onCancel}>Cancel</button>
          <button className="lite-btn lite-btn-primary" onClick={() => onConfirm(path, password || undefined, expiresAt || undefined, maxDownloads ? parseInt(maxDownloads) : undefined)}>
            Create Share Link
          </button>
        </div>
      </div>
    </div>
  );
}

function PreviewModal({ path: filePath, name, isVideo, token, onClose }: { path: string; name: string; isVideo: boolean; token: string; onClose: () => void }) {
  const url = `${API}/api/files/download?path=${encodeURIComponent(filePath)}`;
  const [blobUrl, setBlobUrl] = useState('');

  useEffect(() => {
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => setBlobUrl(URL.createObjectURL(blob)));
    return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [filePath]);

  if (!blobUrl) return null;

  return (
    <div className="lite-preview-overlay" onClick={onClose}>
      {isVideo ? (
        <video className="lite-preview-video" controls autoPlay src={blobUrl} onClick={e => e.stopPropagation()} />
      ) : (
        <img className="lite-preview-image" src={blobUrl} alt={name} onClick={e => e.stopPropagation()} />
      )}
    </div>
  );
}

function TextEditorModal({ path: filePath, name, token, addToast, onClose }: {
  path: string;
  name: string;
  token: string;
  addToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  onClose: () => void;
}) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/files/content?path=${encodeURIComponent(filePath)}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(json => {
        if (json.success) setContent(json.data.content);
        else addToast('error', json.error?.message || 'Could not read file');
      })
      .catch(() => addToast('error', 'Failed to read file'))
      .finally(() => setLoading(false));
  }, [filePath]);

  const save = async () => {
    try {
      const res = await fetch(`${API}/api/files/content`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ path: filePath, content }),
      });
      const json = await res.json();
      if (json.success) { addToast('success', 'File saved'); onClose(); }
      else addToast('error', json.error?.message || 'Failed to save');
    } catch {
      addToast('error', 'Failed to save');
    }
  };

  return (
    <div className="lite-modal-overlay" onClick={onClose}>
      <div className="lite-modal" style={{ width: '80vw', maxWidth: '80vw', height: '70vh' }} onClick={e => e.stopPropagation()}>
        <div className="lite-modal-header">
          <span>{'\u{270F}'} {name}</span>
          <button className="lite-btn-icon" onClick={onClose}>{'\u{2715}'}</button>
        </div>
        <div className="lite-editor-header">
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{filePath}</span>
          <button className="lite-btn lite-btn-sm lite-btn-primary" onClick={save}>
            {'\u{1F4BE}'} Save
          </button>
        </div>
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
          {loading ? (
            <div className="lite-empty"><div className="lite-empty-text">Loading...</div></div>
          ) : (
            <textarea className="lite-textarea" value={content} onChange={e => setContent(e.target.value)} spellCheck={false} />
          )}
        </div>
      </div>
    </div>
  );
}

function AdminPanel({ token, addToast }: { token: string; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [tab, setTab] = useState<'users' | 'groups' | 'shares' | 'audit' | 'trash'>('users');
  return (
    <div className="lite-admin-panel">
      <div className="lite-admin-tabs">
        {(['users', 'groups', 'shares', 'audit', 'trash'] as const).map(t => (
          <button key={t} className={`lite-admin-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      <div className="lite-admin-content">
        {tab === 'users' && <UsersTab token={token} addToast={addToast} />}
        {tab === 'groups' && <GroupsTab token={token} addToast={addToast} />}
        {tab === 'shares' && <SharesTab token={token} addToast={addToast} />}
        {tab === 'audit' && <AuditTab token={token} addToast={addToast} />}
        {tab === 'trash' && <TrashTab token={token} addToast={addToast} />}
      </div>
    </div>
  );
}

function UsersTab({ token, addToast }: { token: string; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showPassword, setShowPassword] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`${API}/api/users`, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) setUsers(json.data as User[]);
  };

  useEffect(() => { load(); }, []);

  const createUser = async (username: string, email: string, password: string, role: string) => {
    const res = await fetch(`${API}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username, email, password, role }),
    });
    const json = await res.json();
    if (json.success) { addToast('success', 'User created'); load(); setShowCreate(false); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const deleteUser = async (id: string) => {
    const res = await fetch(`${API}/api/users/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'User deleted'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const changePassword = async (id: string, password: string) => {
    const res = await fetch(`${API}/api/users/${id}/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ password }),
    });
    const json = await res.json();
    if (json.success) { addToast('success', 'Password changed'); setShowPassword(null); }
    else addToast('error', json.error?.message || 'Failed');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600 }}>Users ({users.length})</h3>
        <button className="lite-btn lite-btn-primary lite-btn-sm" onClick={() => setShowCreate(true)}>+ Add User</button>
      </div>
      <table className="lite-table">
        <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{u.email || '--'}</td>
              <td><span className={`lite-nav-tab ${u.role === 'admin' ? 'active' : ''}`} style={{ fontSize: 11, padding: '2px 8px' }}>{u.role}</span></td>
              <td>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="lite-btn lite-btn-sm" onClick={() => setShowPassword(u.id)}>Password</button>
                  <button className="lite-btn lite-btn-sm lite-btn-danger" onClick={() => deleteUser(u.id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {showCreate && <CreateUserModal onConfirm={createUser} onCancel={() => setShowCreate(false)} />}
      {showPassword && <ChangePasswordModal onConfirm={(pw) => changePassword(showPassword, pw)} onCancel={() => setShowPassword(null)} />}
    </div>
  );
}

function CreateUserModal({ onConfirm, onCancel }: { onConfirm: (u: string, e: string, p: string, r: string) => void; onCancel: () => void }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  return (
    <div className="lite-modal-overlay" onClick={onCancel}>
      <div className="lite-modal" onClick={e => e.stopPropagation()}>
        <div className="lite-modal-header">Create User</div>
        <div className="lite-modal-body">
          <div className="lite-form-group"><label className="lite-form-label">Username</label><input className="lite-form-input" value={username} onChange={e => setUsername(e.target.value)} /></div>
          <div className="lite-form-group"><label className="lite-form-label">Email</label><input className="lite-form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="lite-form-group"><label className="lite-form-label">Password</label><input className="lite-form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} /></div>
          <div className="lite-form-group"><label className="lite-form-label">Role</label><select className="lite-form-select" value={role} onChange={e => setRole(e.target.value)}><option value="user">User</option><option value="admin">Admin</option><option value="guest">Guest</option></select></div>
        </div>
        <div className="lite-modal-footer">
          <button className="lite-btn" onClick={onCancel}>Cancel</button>
          <button className="lite-btn lite-btn-primary" onClick={() => onConfirm(username, email, password, role)} disabled={!username || !password}>Create</button>
        </div>
      </div>
    </div>
  );
}

function ChangePasswordModal({ onConfirm, onCancel }: { onConfirm: (pw: string) => void; onCancel: () => void }) {
  const [pw, setPw] = useState('');
  return (
    <div className="lite-modal-overlay" onClick={onCancel}>
      <div className="lite-modal" onClick={e => e.stopPropagation()}>
        <div className="lite-modal-header">Change Password</div>
        <div className="lite-modal-body">
          <div className="lite-form-group"><label className="lite-form-label">New Password</label><input className="lite-form-input" type="password" value={pw} onChange={e => setPw(e.target.value)} autoFocus onKeyDown={e => e.key === 'Enter' && pw && onConfirm(pw)} /></div>
        </div>
        <div className="lite-modal-footer">
          <button className="lite-btn" onClick={onCancel}>Cancel</button>
          <button className="lite-btn lite-btn-primary" onClick={() => pw && onConfirm(pw)} disabled={!pw}>Update</button>
        </div>
      </div>
    </div>
  );
}

function GroupsTab({ token, addToast }: { token: string; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [groups, setGroups] = useState<Array<{ id: string; name: string; description?: string; created_at: string }>>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [members, setMembers] = useState<Array<{ user_id: string; username: string; role: string }>>([]);

  const load = async () => {
    const res = await fetch(`${API}/api/groups`, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) setGroups(json.data);
  };

  const loadMembers = async (id: string) => {
    const res = await fetch(`${API}/api/groups/${id}/members`, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) setMembers(json.data);
  };

  useEffect(() => { load(); }, []);

  const createGroup = async (name: string, desc: string) => {
    const res = await fetch(`${API}/api/groups`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, description: desc }),
    });
    const json = await res.json();
    if (json.success) { addToast('success', 'Group created'); load(); setShowCreate(false); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const deleteGroup = async (id: string) => {
    const res = await fetch(`${API}/api/groups/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'Group deleted'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const addMember = async (groupId: string, userId: string) => {
    const res = await fetch(`${API}/api/groups/${groupId}/members`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ user_id: userId }),
    });
    const json = await res.json();
    if (json.success) { addToast('success', 'Member added'); loadMembers(groupId); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const removeMember = async (groupId: string, userId: string) => {
    const res = await fetch(`${API}/api/groups/${groupId}/members/${userId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'Member removed'); loadMembers(groupId); }
    else addToast('error', json.error?.message || 'Failed');
  };

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>Groups</h3>
          <button className="lite-btn lite-btn-primary lite-btn-sm" onClick={() => setShowCreate(true)}>+ Add Group</button>
        </div>
        <table className="lite-table">
          <thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
          <tbody>
            {groups.map(g => (
              <tr key={g.id}>
                <td><button style={{ border: 'none', background: 'none', color: 'var(--primary)', cursor: 'pointer' }} onClick={() => { setSelectedGroup(g.id); loadMembers(g.id); }}>{g.name}</button></td>
                <td>{g.description || '--'}</td>
                <td><button className="lite-btn lite-btn-sm lite-btn-danger" onClick={() => deleteGroup(g.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selectedGroup && (
        <div style={{ flex: 1 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Members</h3>
          <AddMemberModal groupId={selectedGroup} onConfirm={addMember} />
          <table className="lite-table" style={{ marginTop: 12 }}>
            <thead><tr><th>Username</th><th>Role</th><th>Actions</th></tr></thead>
            <tbody>
              {members.map(m => (
                <tr key={m.user_id}>
                  <td>{m.username}</td>
                  <td>{m.role}</td>
                  <td><button className="lite-btn lite-btn-sm lite-btn-danger" onClick={() => removeMember(selectedGroup, m.user_id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showCreate && (
        <div className="lite-modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="lite-modal" onClick={e => e.stopPropagation()}>
            <div className="lite-modal-header">Create Group</div>
            <div className="lite-modal-body">
              <CreateGroupForm onConfirm={createGroup} onCancel={() => setShowCreate(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CreateGroupForm({ onConfirm, onCancel }: { onConfirm: (n: string, d: string) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  return (
    <>
      <div className="lite-form-group"><label className="lite-form-label">Name</label><input className="lite-form-input" value={name} onChange={e => setName(e.target.value)} /></div>
      <div className="lite-form-group"><label className="lite-form-label">Description</label><input className="lite-form-input" value={desc} onChange={e => setDesc(e.target.value)} /></div>
      <div className="lite-modal-footer" style={{ padding: 0, border: 'none', marginTop: 16 }}>
        <button className="lite-btn" onClick={onCancel}>Cancel</button>
        <button className="lite-btn lite-btn-primary" onClick={() => onConfirm(name, desc)} disabled={!name}>Create</button>
      </div>
    </>
  );
}

function AddMemberModal({ groupId, onConfirm }: { groupId: string; onConfirm: (gid: string, uid: string) => void }) {
  const [userId, setUserId] = useState('');
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      <input className="lite-form-input" placeholder="User ID..." value={userId} onChange={e => setUserId(e.target.value)} style={{ flex: 1 }} />
      <button className="lite-btn lite-btn-primary lite-btn-sm" onClick={() => userId && onConfirm(groupId, userId)} disabled={!userId}>Add</button>
    </div>
  );
}

function SharesTab({ token, addToast }: { token: string; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [shares, setShares] = useState<Array<{ id: string; virtual_path: string; token: string; password: string | null; expires_at: string | null; max_downloads: number | null; download_count: number; created_by: string; created_at: string }>>([]);

  const load = async () => {
    const res = await fetch(`${API}/api/shares`, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) setShares(json.data);
  };

  useEffect(() => { load(); }, []);

  const deleteShare = async (id: string) => {
    const res = await fetch(`${API}/api/shares/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'Share deleted'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  return (
    <div>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Shares ({shares.length})</h3>
      <table className="lite-table">
        <thead><tr><th>Path</th><th>Token</th><th>Password</th><th>Downloads</th><th>Expires</th><th>Max DL</th><th>Actions</th></tr></thead>
        <tbody>
          {shares.map(s => (
            <tr key={s.id}>
              <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.virtual_path}</td>
              <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{s.token.slice(0, 8)}...</td>
              <td>{s.password ? 'Yes' : 'No'}</td>
              <td>{s.download_count}</td>
              <td>{s.expires_at ? new Date(s.expires_at).toLocaleDateString() : 'Never'}</td>
              <td>{s.max_downloads ?? 'Unlimited'}</td>
              <td><button className="lite-btn lite-btn-sm lite-btn-danger" onClick={() => deleteShare(s.id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AuditTab({ token, addToast }: { token: string; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [logs, setLogs] = useState<Array<{ id: string; user_id: string | null; action: string; resource: string | null; created_at: string }>>([]);

  const load = async () => {
    const res = await fetch(`${API}/api/audit`, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) setLogs(json.data);
  };

  useEffect(() => { load(); }, []);

  const clear = async () => {
    const res = await fetch(`${API}/api/audit`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'Audit logs cleared'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600 }}>Audit Logs ({logs.length})</h3>
        <button className="lite-btn lite-btn-sm lite-btn-danger" onClick={clear}>Clear All</button>
      </div>
      <table className="lite-table">
        <thead><tr><th>Action</th><th>User ID</th><th>Resource</th><th>Date</th></tr></thead>
        <tbody>
          {logs.map(l => (
            <tr key={l.id}>
              <td><span className="lite-nav-tab" style={{ fontSize: 11, padding: '2px 8px' }}>{l.action}</span></td>
              <td>{l.user_id || 'anonymous'}</td>
              <td>{l.resource || '--'}</td>
              <td>{formatDate(l.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrashTab({ token, addToast }: { token: string; addToast: (type: 'success' | 'error' | 'info', msg: string) => void }) {
  const [items, setItems] = useState<Array<{ id: string; original_path: string; deleted_at: string }>>([]);

  const load = async () => {
    const res = await fetch(`${API}/api/trash`, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) setItems(json.data);
  };

  useEffect(() => { load(); }, []);

  const restore = async (id: string) => {
    const res = await fetch(`${API}/api/trash/restore`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    });
    const json = await res.json();
    if (json.success) { addToast('success', 'Restored'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const permanentDelete = async (id: string) => {
    const res = await fetch(`${API}/api/trash/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'Permanently deleted'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  const emptyTrash = async () => {
    const res = await fetch(`${API}/api/trash`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.success) { addToast('success', 'Trash emptied'); load(); }
    else addToast('error', json.error?.message || 'Failed');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600 }}>Trash ({items.length})</h3>
        <button className="lite-btn lite-btn-sm lite-btn-danger" onClick={emptyTrash}>Empty Trash</button>
      </div>
      <table className="lite-table">
        <thead><tr><th>Original Path</th><th>Deleted</th><th>Actions</th></tr></thead>
        <tbody>
          {items.map(i => (
            <tr key={i.id}>
              <td style={{ maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.original_path}</td>
              <td>{formatDate(i.deleted_at)}</td>
              <td>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="lite-btn lite-btn-sm" onClick={() => restore(i.id)}>Restore</button>
                  <button className="lite-btn lite-btn-sm lite-btn-danger" onClick={() => permanentDelete(i.id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
