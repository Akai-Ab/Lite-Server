import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState, useEffect, useCallback, useRef } from 'react';
const API = '';
function formatSize(bytes) {
    if (bytes === 0)
        return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    let s = bytes;
    while (s >= 1024 && i < units.length - 1) {
        s /= 1024;
        i++;
    }
    return `${s.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}
function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function getFileIcon(item) {
    if (item.type === 'directory')
        return '\u{1F4C1}';
    const ext = item.name.split('.').pop()?.toLowerCase() || '';
    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'].includes(ext))
        return '\u{1F5BC}';
    if (['mp4', 'webm', 'mkv', 'avi', 'mov', 'wmv'].includes(ext))
        return '\u{1F3AC}';
    if (['mp3', 'wav', 'ogg', 'flac', 'aac'].includes(ext))
        return '\u{1F3B5}';
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext))
        return '\u{1F4E6}';
    if (['pdf'].includes(ext))
        return '\u{1F4D5}';
    if (['doc', 'docx'].includes(ext))
        return '\u{1F4DD}';
    if (['xls', 'xlsx', 'csv'].includes(ext))
        return '\u{1F4CA}';
    if (['ppt', 'pptx'].includes(ext))
        return '\u{1F4CA}';
    if (['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'rb', 'go', 'rs', 'swift', 'kt'].includes(ext))
        return '\u{1F4BB}';
    if (['html', 'css', 'scss', 'less'].includes(ext))
        return '\u{1F310}';
    if (['json', 'xml', 'yaml', 'yml', 'toml'].includes(ext))
        return '\u{2699}';
    if (['md', 'txt', 'log'].includes(ext))
        return '\u{1F4C4}';
    return '\u{1F4C4}';
}
function getFileCategory(file) {
    if (file.type === 'directory')
        return 'Folders';
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'].includes(ext))
        return 'Images';
    if (['mp4', 'webm', 'mkv', 'avi', 'mov', 'wmv'].includes(ext))
        return 'Videos';
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext))
        return 'Archive';
    if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'md', 'txt'].includes(ext))
        return 'Documents';
    return 'All';
}
export default function App() {
    const [token, setToken] = useState(localStorage.getItem('ar-web-token') || '');
    const [user, setUser] = useState(() => {
        const u = localStorage.getItem('ar-web-user');
        return u ? JSON.parse(u) : null;
    });
    const [theme, setTheme] = useState(localStorage.getItem('ar-theme') || 'light');
    const [toasts, setToasts] = useState([]);
    const addToast = useCallback((type, message) => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev.slice(-4), { id, type, message }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
    }, []);
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('ar-theme', theme);
    }, [theme]);
    const saveAuth = (t, u) => {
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
        return (_jsxs(_Fragment, { children: [_jsx(LoginPage, { saveAuth: saveAuth, addToast: addToast }), _jsx(ToastContainer, { toasts: toasts })] }));
    }
    return (_jsxs("div", { className: "lite-app", children: [_jsx(Header, { user: user, theme: theme, setTheme: setTheme, clearAuth: clearAuth, addToast: addToast }), _jsx(MainApp, { token: token, user: user, addToast: addToast, clearAuth: clearAuth }), _jsx(ToastContainer, { toasts: toasts })] }));
}
function ToastContainer({ toasts }) {
    return (_jsx("div", { className: "lite-toast-container", children: toasts.map(t => (_jsx("div", { className: `lite-toast lite-toast-${t.type}`, children: t.message }, t.id))) }));
}
function LoginPage({ saveAuth, addToast }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const login = async () => {
        setLoading(true);
        try {
            if (!username.trim() || !password.trim()) {
                addToast('error', 'Please enter both username and password');
                setLoading(false);
                return;
            }
            const res = await fetch(`${API}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });
            const json = await res.json();
            if (!json.success) {
                addToast('error', json.error?.message || 'Invalid credentials');
                setLoading(false);
                return;
            }
            saveAuth(json.data.token, json.data.user);
            addToast('success', 'Welcome back, ' + json.data.user.username + '!');
        }
        catch {
            addToast('error', 'Unable to connect to server');
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsxs("div", { className: "lite-login-page", children: [_jsxs("div", { className: "lite-login-bg-shapes", children: [_jsx("div", { className: "lite-login-shape" }), _jsx("div", { className: "lite-login-shape" }), _jsx("div", { className: "lite-login-shape" }), _jsx("div", { className: "lite-login-shape" })] }), _jsxs("div", { className: "lite-login-box", children: [_jsx("div", { className: "lite-login-logo", children: '\u{26A1}' }), _jsx("div", { className: "lite-login-title", children: "Lite-Server" }), _jsx("div", { className: "lite-login-sub", children: "Self-hosted file management platform" }), _jsxs("div", { className: "lite-login-group", children: [_jsx("span", { className: "lite-login-icon", children: '\u{1F464}' }), _jsx("input", { className: "lite-login-input", placeholder: "Username", value: username, onChange: e => setUsername(e.target.value), onKeyDown: e => e.key === 'Enter' && login(), autoFocus: true, disabled: loading })] }), _jsxs("div", { className: "lite-login-group", children: [_jsx("span", { className: "lite-login-icon", children: '\u{1F512}' }), _jsx("input", { className: "lite-login-input", type: "password", placeholder: "Password", value: password, onChange: e => setPassword(e.target.value), onKeyDown: e => e.key === 'Enter' && login(), disabled: loading })] }), _jsx("button", { className: "lite-login-btn", onClick: login, disabled: loading || !username || !password, children: loading ? _jsxs(_Fragment, { children: [_jsx("span", { className: "lite-login-spinner" }), " Signing in..."] }) : 'Sign In' }), _jsxs("div", { className: "lite-login-hint", children: ["Default credentials:", _jsx("br", {}), _jsx("strong", { children: "admin" }), " / ", _jsx("strong", { children: "admin" })] })] })] }));
}
function Header({ user, theme, setTheme, clearAuth, addToast }) {
    return (_jsxs("header", { className: "lite-header", children: [_jsxs("div", { className: "lite-header-left", children: [_jsx("span", { className: "lite-logo", children: "Lite-Server" }), _jsx("span", { className: "lite-header-badge", children: "v1.0" })] }), _jsxs("div", { className: "lite-header-right", children: [_jsx("button", { className: "lite-btn-icon", onClick: () => setTheme(theme === 'light' ? 'dark' : 'light'), title: theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode', children: theme === 'light' ? '\u{263E}' : '\u{2600}' }), _jsxs("div", { className: "lite-header-user", children: [_jsx("div", { className: "lite-header-avatar", children: user.username.charAt(0).toUpperCase() }), _jsxs("div", { children: [_jsx("div", { className: "lite-header-name", children: user.username }), _jsx("div", { className: "lite-header-role", children: user.role })] })] }), _jsxs("button", { className: "lite-btn lite-btn-sm lite-btn-ghost", onClick: () => { clearAuth(); addToast('info', 'You have been logged out'); }, children: ['\u{2192}', " Logout"] })] })] }));
}
function MainApp({ token, user, addToast, clearAuth }) {
    const [view, setView] = useState('files');
    return (_jsxs("div", { className: "lite-main", children: [_jsx(Sidebar, { view: view, setView: setView, user: user }), _jsx("div", { className: "lite-content", children: view === 'files' ? (_jsx(FileExplorer, { token: token, addToast: addToast, clearAuth: clearAuth })) : (_jsx(AdminPanel, { token: token, addToast: addToast })) })] }));
}
function Sidebar({ view, setView, user }) {
    const [stats, setStats] = useState(null);
    useEffect(() => {
        const token = localStorage.getItem('ar-web-token');
        fetch(`${API}/metrics`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }).then(r => r.json()).then(d => {
            if (d.success)
                setStats(d.data);
        }).catch(() => { });
    }, []);
    return (_jsxs("div", { className: "lite-sidebar", children: [_jsxs("div", { className: "lite-sidebar-section", children: [_jsx("div", { className: "lite-sidebar-title", children: "Navigation" }), _jsxs("button", { className: `lite-sidebar-item ${view === 'files' ? 'active' : ''}`, onClick: () => setView('files'), children: [_jsx("span", { className: "lite-sidebar-icon", children: '\u{1F4C1}' }), " File Explorer"] }), user.role === 'admin' && (_jsxs("button", { className: `lite-sidebar-item ${view === 'admin' ? 'active' : ''}`, onClick: () => setView('admin'), children: [_jsx("span", { className: "lite-sidebar-icon", children: '\u{2699}' }), " Admin Console"] }))] }), stats && (_jsxs("div", { className: "lite-sidebar-stats", children: [_jsx("div", { className: "lite-sidebar-title", children: "System Stats" }), _jsxs("div", { className: "lite-stats-row", children: [_jsx("span", { children: "Users" }), _jsx("span", { children: stats.userCount })] }), _jsxs("div", { className: "lite-stats-row", children: [_jsx("span", { children: "Active Shares" }), _jsx("span", { children: stats.shareCount })] }), _jsxs("div", { className: "lite-stats-row", children: [_jsx("span", { children: "Trash Items" }), _jsx("span", { children: stats.trashCount })] }), _jsxs("div", { className: "lite-stats-row", children: [_jsx("span", { children: "Audit Entries" }), _jsx("span", { children: stats.auditCount })] })] }))] }));
}
function FileExplorer({ token, addToast, clearAuth }) {
    const [currentPath, setCurrentPath] = useState('/');
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState(new Set());
    const [viewMode, setViewMode] = useState('list');
    const [category, setCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [showSearch, setShowSearch] = useState(false);
    const [clipboard, setClipboard] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [modal, setModal] = useState({ type: '' });
    const headers = useRef({ Authorization: `Bearer ${token}` });
    const loadFiles = useCallback(async (dir) => {
        setLoading(true);
        try {
            const p = dir ?? currentPath;
            const res = await fetch(`${API}/api/files?path=${encodeURIComponent(p)}`, { headers: headers.current });
            if (res.status === 401) {
                clearAuth();
                return;
            }
            const json = await res.json();
            if (json.success)
                setFiles(json.data);
            else
                addToast('error', json.error?.message || 'Failed to load files');
        }
        catch {
            addToast('error', 'Network error');
        }
        finally {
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
                    if (json.success)
                        setFiles(json.data);
                }
                catch { /* ignore */ }
            }, 300);
            return () => clearTimeout(timer);
        }
        else if (!searchQuery) {
            loadFiles(currentPath);
        }
    }, [searchQuery, showSearch, currentPath]);
    const navigate = (dirPath) => {
        setCurrentPath(dirPath);
        setSelected(new Set());
        setShowSearch(false);
        setSearchQuery('');
    };
    const breadcrumbs = currentPath.split('/').filter(Boolean);
    const filtered = files.filter(f => {
        if (category === 'All')
            return true;
        return getFileCategory(f) === category;
    });
    const toggleSelect = (path) => {
        const next = new Set(selected);
        if (next.has(path))
            next.delete(path);
        else
            next.add(path);
        setSelected(next);
    };
    const selectAll = () => {
        if (selected.size === filtered.length)
            setSelected(new Set());
        else
            setSelected(new Set(filtered.map(f => f.virtual_path)));
    };
    const apiCall = async (method, url, body) => {
        const res = await fetch(url, {
            method,
            headers: { ...headers.current, 'Content-Type': body ? 'application/json' : '' },
            body: body ? JSON.stringify(body) : undefined,
        });
        const json = await res.json();
        if (!json.success) {
            addToast('error', json.error?.message || 'Operation failed');
            return null;
        }
        return json.data;
    };
    const handleDownload = (filePath, isDir) => {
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
    const handleCreateFolder = async (name) => {
        const fullPath = currentPath.endsWith('/') ? `${currentPath}${name}` : `${currentPath}/${name}`;
        const data = await apiCall('POST', `${API}/api/files/mkdir`, { path: fullPath });
        if (data) {
            addToast('success', 'Folder created');
            loadFiles(currentPath);
        }
        setModal({ type: '' });
    };
    const handleRename = async (oldPath, newName) => {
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
        if (!clipboard)
            return;
        const data = clipboard.action === 'copy'
            ? await apiCall('POST', `${API}/api/files/copy`, { sources: clipboard.sources, destination: currentPath })
            : await apiCall('POST', `${API}/api/files/move`, { sources: clipboard.sources, destination: currentPath });
        if (!data)
            return;
        addToast('success', 'Done');
        setClipboard(null);
        loadFiles(currentPath);
    };
    const handleCreateShare = async (filePath, password, expiresAt, maxDownloads) => {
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
    const handleFileUpload = async (fileList) => {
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
                }
                else {
                    addToast('error', json.error?.message || 'Upload failed');
                }
            }
            catch {
                addToast('error', 'Upload failed');
            }
        }
        loadFiles(currentPath);
        setUploadProgress(0);
    };
    const isImage = (name) => /\.(jpg|jpeg|png|gif|svg|webp|bmp|ico)$/i.test(name);
    const isVideo = (name) => /\.(mp4|webm|mkv|avi|mov|wmv)$/i.test(name);
    const isText = (name) => /\.(txt|md|json|js|ts|jsx|tsx|py|java|c|cpp|h|cs|rb|go|rs|swift|kt|html|css|scss|less|xml|yaml|yml|toml|log|sh|bash|zsh|env|cfg|ini|conf|sql)$/i.test(name);
    const handleFileClick = (file) => {
        if (file.type === 'directory') {
            navigate(file.virtual_path);
        }
        else if (isImage(file.name) || isVideo(file.name)) {
            setModal({ type: 'preview', data: { path: file.virtual_path, name: file.name, isVideo: isVideo(file.name) } });
        }
        else if (isText(file.name)) {
            setModal({ type: 'editor', data: { path: file.virtual_path, name: file.name } });
        }
        else {
            handleDownload(file.virtual_path, false);
        }
    };
    const onDrop = useCallback(async (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files.length > 0) {
            await handleFileUpload(e.dataTransfer.files);
        }
    }, [currentPath, token]);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "lite-toolbar", children: [_jsxs("div", { className: "lite-toolbar-group", children: [_jsxs("button", { className: "lite-btn lite-btn-sm", onClick: () => { setSelected(new Set()); loadFiles(currentPath); }, children: ['\u21BB', " Refresh"] }), _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-primary", onClick: () => setModal({ type: 'mkdir' }), children: "+ New Folder" })] }), _jsxs("div", { className: "lite-toolbar-group", children: [_jsxs("label", { className: "lite-btn lite-btn-sm", style: { cursor: 'pointer' }, children: ['\u21E7', " Upload", _jsx("input", { type: "file", multiple: true, style: { display: 'none' }, onChange: e => e.target.files && handleFileUpload(e.target.files) })] }), _jsxs("label", { className: "lite-btn lite-btn-sm", style: { cursor: 'pointer' }, children: ['\u{1F4C2}', " Folder", _jsx("input", { type: "file", ...{ webkitdirectory: '' }, multiple: true, style: { display: 'none' }, onChange: e => e.target.files && handleFileUpload(e.target.files) })] })] }), selected.size > 0 && (_jsxs("div", { className: "lite-toolbar-group", children: [_jsxs("span", { className: "lite-toolbar-info", children: [selected.size, " selected"] }), _jsxs("button", { className: "lite-btn lite-btn-sm", onClick: () => {
                                    Array.from(selected).forEach(s => {
                                        const f = files.find(x => x.virtual_path === s);
                                        if (f)
                                            handleDownload(f.virtual_path, f.type === 'directory');
                                    });
                                }, children: ['\u21E9', " DL"] }), _jsx("button", { className: "lite-btn lite-btn-sm", onClick: handleCopy, children: "Copy" }), _jsx("button", { className: "lite-btn lite-btn-sm", onClick: handleCut, children: "Cut" }), selected.size === 1 && (_jsxs(_Fragment, { children: [_jsx("button", { className: "lite-btn lite-btn-sm", onClick: () => {
                                            const p = Array.from(selected)[0];
                                            const nm = p.split('/').pop() || '';
                                            setModal({ type: 'rename', data: { oldPath: p, name: nm } });
                                        }, children: "Rename" }), _jsx("button", { className: "lite-btn lite-btn-sm", onClick: () => setModal({ type: 'share', data: { path: Array.from(selected)[0] } }), children: "Share" })] })), _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: handleBulkDelete, children: "Delete" })] })), clipboard && (_jsx("div", { className: "lite-toolbar-group", children: _jsxs("button", { className: "lite-btn lite-btn-sm lite-btn-primary", onClick: handlePaste, children: ['\u{1F4CB}', " Paste (", clipboard.sources.length, ")"] }) })), _jsx("div", { className: "lite-toolbar-spacer" }), _jsxs("div", { className: "lite-toolbar-group", children: [_jsxs("span", { className: "lite-toolbar-info", children: [filtered.length, " items"] }), _jsx("button", { className: `lite-btn-icon ${showSearch ? 'active' : ''}`, onClick: () => setShowSearch(!showSearch), children: '\u{1F50D}' }), _jsxs("div", { className: "lite-btn-group", children: [_jsx("button", { className: `lite-btn lite-btn-sm ${viewMode === 'list' ? 'active' : ''}`, onClick: () => setViewMode('list'), children: '\u2630' }), _jsx("button", { className: `lite-btn lite-btn-sm ${viewMode === 'grid' ? 'active' : ''}`, onClick: () => setViewMode('grid'), children: '\u25A6' })] })] })] }), _jsxs("div", { className: "lite-breadcrumb", children: [_jsxs("button", { className: "lite-breadcrumb-item", onClick: () => navigate('/'), children: ['\u{1F3E0}', " Home"] }), breadcrumbs.map((name, i) => {
                        const fullPath = '/' + breadcrumbs.slice(0, i + 1).join('/');
                        return (_jsxs(React.Fragment, { children: [_jsx("span", { className: "lite-breadcrumb-sep", children: '\u203A' }), _jsx("button", { className: "lite-breadcrumb-item", onClick: () => navigate(fullPath), children: name })] }, fullPath));
                    }), breadcrumbs.length > 0 && (_jsx("span", { className: "lite-toolbar-info", style: { marginLeft: 'auto', background: 'var(--bg-secondary)' }, children: currentPath }))] }), showSearch && (_jsxs("div", { className: "lite-search-bar", children: [_jsx("input", { className: "lite-search-input", placeholder: "Search files by name...", value: searchQuery, onChange: e => setSearchQuery(e.target.value), autoFocus: true }), _jsx("div", { className: "lite-filter-chips", children: ['All', 'Images', 'Videos', 'Documents', 'Archive', 'Folders'].map(cat => (_jsx("button", { className: `lite-chip ${category === cat ? 'active' : ''}`, onClick: () => setCategory(cat), children: cat }, cat))) })] })), _jsxs("div", { className: "lite-files-area", onDragOver: e => { e.preventDefault(); setIsDragging(true); }, onDragLeave: () => setIsDragging(false), onDrop: onDrop, children: [isDragging && (_jsx("div", { className: "lite-upload-overlay", children: _jsxs("div", { className: "lite-upload-text", children: ['\u{1F4E5}', " Drop files to upload"] }) })), uploadProgress > 0 && uploadProgress < 100 && (_jsx("div", { style: { padding: '8px 0' }, children: _jsx("div", { className: "lite-progress", children: _jsx("div", { className: "lite-progress-bar", style: { width: `${uploadProgress}%` } }) }) })), loading ? (_jsx("div", { className: "lite-files-area", children: [1, 2, 3, 4, 5, 6, 7, 8].map(i => (_jsxs("div", { className: "lite-skeleton-row", children: [_jsx("div", { className: "lite-skeleton lite-skeleton-cell", style: { width: 16, height: 16, borderRadius: 4 } }), _jsx("div", { className: "lite-skeleton lite-skeleton-cell", style: { width: `${40 + i * 8}%` } }), _jsx("div", { className: "lite-skeleton lite-skeleton-cell", style: { width: '60%' } }), _jsx("div", { className: "lite-skeleton lite-skeleton-cell", style: { width: '70%' } })] }, i))) })) : filtered.length === 0 ? (_jsxs("div", { className: "lite-empty", children: [_jsx("div", { className: "lite-empty-icon", children: searchQuery ? '\u{1F50D}' : '\u{1F4C2}' }), _jsx("div", { className: "lite-empty-text", children: searchQuery ? 'No files match your search' : 'This folder is empty' }), _jsx("div", { className: "lite-empty-sub", children: searchQuery ? 'Try a different search term or browse another folder.' : 'Drop files here or use the upload button to get started.' })] })) : viewMode === 'list' ? (_jsxs("div", { className: "lite-file-list", children: [_jsxs("div", { className: "lite-file-row lite-file-row-header", children: [_jsx("span", { children: _jsx("input", { type: "checkbox", checked: selected.size === filtered.length && filtered.length > 0, onChange: selectAll }) }), _jsx("span", { children: "Name" }), _jsx("span", { children: "Size" }), _jsx("span", { children: "Modified" })] }), filtered.map(f => (_jsxs("div", { className: `lite-file-row ${selected.has(f.virtual_path) ? 'selected' : ''}`, children: [_jsx("span", { children: _jsx("input", { type: "checkbox", checked: selected.has(f.virtual_path), onChange: () => toggleSelect(f.virtual_path) }) }), _jsxs("span", { className: "lite-file-name", onDoubleClick: () => handleFileClick(f), onClick: () => toggleSelect(f.virtual_path), children: [_jsx("span", { className: "lite-file-icon", children: getFileIcon(f) }), _jsx("span", { children: f.name })] }), _jsx("span", { className: "lite-file-size", children: f.type === 'directory' ? '--' : formatSize(f.size) }), _jsx("span", { className: "lite-file-date", children: formatDate(f.modified_at) })] }, f.virtual_path)))] })) : (_jsx("div", { className: "lite-grid-view", children: filtered.map(f => (_jsxs("div", { className: `lite-grid-item ${selected.has(f.virtual_path) ? 'selected' : ''}`, onClick: () => toggleSelect(f.virtual_path), onDoubleClick: () => handleFileClick(f), children: [_jsx("div", { className: "lite-grid-icon", children: getFileIcon(f) }), _jsx("div", { className: "lite-grid-name", children: f.name })] }, f.virtual_path))) }))] }), modal.type === 'mkdir' && (_jsx(MkdirModal, { onConfirm: handleCreateFolder, onCancel: () => setModal({ type: '' }) })), modal.type === 'rename' && (_jsx(RenameModal, { name: modal.data?.name || '', onConfirm: (newName) => handleRename(modal.data?.oldPath || '', newName), onCancel: () => setModal({ type: '' }) })), modal.type === 'share' && (_jsx(ShareModal, { path: modal.data?.path || '', onConfirm: handleCreateShare, onCancel: () => setModal({ type: '' }) })), modal.type === 'preview' && (_jsx(PreviewModal, { path: modal.data?.path || '', name: modal.data?.name || '', isVideo: modal.data?.isVideo || false, token: token, onClose: () => setModal({ type: '' }) })), modal.type === 'editor' && (_jsx(TextEditorModal, { path: modal.data?.path || '', name: modal.data?.name || '', token: token, addToast: addToast, onClose: () => { setModal({ type: '' }); loadFiles(currentPath); } }))] }));
}
function MkdirModal({ onConfirm, onCancel }) {
    const [name, setName] = useState('');
    return (_jsx("div", { className: "lite-modal-overlay", onClick: onCancel, children: _jsxs("div", { className: "lite-modal", onClick: e => e.stopPropagation(), children: [_jsx("div", { className: "lite-modal-header", children: "New Folder" }), _jsx("div", { className: "lite-modal-body", children: _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Folder Name" }), _jsx("input", { className: "lite-form-input", value: name, onChange: e => setName(e.target.value), autoFocus: true, onKeyDown: e => e.key === 'Enter' && name && onConfirm(name) })] }) }), _jsxs("div", { className: "lite-modal-footer", children: [_jsx("button", { className: "lite-btn", onClick: onCancel, children: "Cancel" }), _jsx("button", { className: "lite-btn lite-btn-primary", onClick: () => name && onConfirm(name), disabled: !name, children: "Create" })] })] }) }));
}
function RenameModal({ name, onConfirm, onCancel }) {
    const [newName, setNewName] = useState(name);
    return (_jsx("div", { className: "lite-modal-overlay", onClick: onCancel, children: _jsxs("div", { className: "lite-modal", onClick: e => e.stopPropagation(), children: [_jsx("div", { className: "lite-modal-header", children: "Rename" }), _jsx("div", { className: "lite-modal-body", children: _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "New Name" }), _jsx("input", { className: "lite-form-input", value: newName, onChange: e => setNewName(e.target.value), autoFocus: true, onKeyDown: e => e.key === 'Enter' && newName && onConfirm(newName) })] }) }), _jsxs("div", { className: "lite-modal-footer", children: [_jsx("button", { className: "lite-btn", onClick: onCancel, children: "Cancel" }), _jsx("button", { className: "lite-btn lite-btn-primary", onClick: () => newName && onConfirm(newName), disabled: !newName, children: "Rename" })] })] }) }));
}
function ShareModal({ path, onConfirm, onCancel }) {
    const [password, setPassword] = useState('');
    const [expiresAt, setExpiresAt] = useState('');
    const [maxDownloads, setMaxDownloads] = useState('');
    return (_jsx("div", { className: "lite-modal-overlay", onClick: onCancel, children: _jsxs("div", { className: "lite-modal", onClick: e => e.stopPropagation(), children: [_jsx("div", { className: "lite-modal-header", children: "Create Share Link" }), _jsxs("div", { className: "lite-modal-body", children: [_jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "File" }), _jsx("div", { style: { fontSize: 13, padding: '8px 0', wordBreak: 'break-all' }, children: path })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Password (optional)" }), _jsx("input", { className: "lite-form-input", type: "text", value: password, onChange: e => setPassword(e.target.value), placeholder: "Leave empty for no password" })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Expires At (optional)" }), _jsx("input", { className: "lite-form-input", type: "datetime-local", value: expiresAt, onChange: e => setExpiresAt(e.target.value) })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Max Downloads (optional)" }), _jsx("input", { className: "lite-form-input", type: "number", value: maxDownloads, onChange: e => setMaxDownloads(e.target.value), placeholder: "Unlimited" })] })] }), _jsxs("div", { className: "lite-modal-footer", children: [_jsx("button", { className: "lite-btn", onClick: onCancel, children: "Cancel" }), _jsx("button", { className: "lite-btn lite-btn-primary", onClick: () => onConfirm(path, password || undefined, expiresAt || undefined, maxDownloads ? parseInt(maxDownloads) : undefined), children: "Create Share Link" })] })] }) }));
}
function PreviewModal({ path: filePath, name, isVideo, token, onClose }) {
    const url = `${API}/api/files/download?path=${encodeURIComponent(filePath)}`;
    const [blobUrl, setBlobUrl] = useState('');
    useEffect(() => {
        fetch(url, { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.blob())
            .then(blob => setBlobUrl(URL.createObjectURL(blob)));
        return () => { if (blobUrl)
            URL.revokeObjectURL(blobUrl); };
    }, [filePath]);
    if (!blobUrl)
        return null;
    return (_jsxs("div", { className: "lite-preview-overlay", onClick: onClose, children: [_jsx("button", { className: "lite-preview-close", onClick: onClose, children: '\u2715' }), isVideo ? (_jsx("video", { className: "lite-preview-video", controls: true, autoPlay: true, src: blobUrl, onClick: e => e.stopPropagation() })) : (_jsx("img", { className: "lite-preview-image", src: blobUrl, alt: name, onClick: e => e.stopPropagation() }))] }));
}
function TextEditorModal({ path: filePath, name, token, addToast, onClose }) {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        fetch(`${API}/api/files/content?path=${encodeURIComponent(filePath)}`, { headers: { Authorization: `Bearer ${token}` } })
            .then(r => r.json())
            .then(json => {
            if (json.success)
                setContent(json.data.content);
            else
                addToast('error', json.error?.message || 'Could not read file');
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
            if (json.success) {
                addToast('success', 'File saved');
                onClose();
            }
            else
                addToast('error', json.error?.message || 'Failed to save');
        }
        catch {
            addToast('error', 'Failed to save');
        }
    };
    return (_jsx("div", { className: "lite-modal-overlay", onClick: onClose, children: _jsxs("div", { className: "lite-modal", style: { width: '80vw', maxWidth: '80vw', height: '70vh' }, onClick: e => e.stopPropagation(), children: [_jsxs("div", { className: "lite-modal-header", children: [_jsxs("span", { children: ['\u{270F}', " ", name] }), _jsx("button", { className: "lite-btn-icon", onClick: onClose, children: '\u{2715}' })] }), _jsxs("div", { className: "lite-editor-header", children: [_jsx("span", { style: { fontSize: 12, color: 'var(--text-secondary)' }, children: filePath }), _jsxs("button", { className: "lite-btn lite-btn-sm lite-btn-primary", onClick: save, children: ['\u{1F4BE}', " Save"] })] }), _jsx("div", { style: { flex: 1, overflow: 'hidden', display: 'flex' }, children: loading ? (_jsx("div", { className: "lite-empty", children: _jsx("div", { className: "lite-empty-text", children: "Loading..." }) })) : (_jsx("textarea", { className: "lite-textarea", value: content, onChange: e => setContent(e.target.value), spellCheck: false })) })] }) }));
}
function AdminPanel({ token, addToast }) {
    const [tab, setTab] = useState('users');
    const [counts, setCounts] = useState({ users: 0, shares: 0, trash: 0, audit: 0 });
    const loadCounts = async () => {
        try {
            const res = await fetch(`${API}/api/users`, { headers: { Authorization: `Bearer ${token}` } });
            const users = await res.json();
            const uCount = users.success ? users.data.length : 0;
            const sRes = await fetch(`${API}/api/shares`, { headers: { Authorization: `Bearer ${token}` } });
            const shares = await sRes.json();
            const sCount = shares.success ? shares.data.length : 0;
            const tRes = await fetch(`${API}/api/trash`, { headers: { Authorization: `Bearer ${token}` } });
            const trash = await tRes.json();
            const tCount = trash.success ? trash.data.length : 0;
            const aRes = await fetch(`${API}/api/audit`, { headers: { Authorization: `Bearer ${token}` } });
            const audit = await aRes.json();
            const aCount = audit.success ? audit.data.length : 0;
            setCounts({ users: uCount, shares: sCount, trash: tCount, audit: aCount });
        }
        catch { /* ignore */ }
    };
    useEffect(() => { loadCounts(); }, []);
    return (_jsxs("div", { className: "lite-admin-panel", children: [_jsxs("div", { className: "lite-admin-header", children: [_jsx("div", { className: "lite-admin-title", children: "Admin Console" }), _jsx("div", { className: "lite-admin-subtitle", children: "Manage users, groups, shares, audit logs, and trash" }), _jsxs("div", { className: "lite-stats-grid", children: [_jsxs("div", { className: "lite-stat-card", children: [_jsxs("div", { className: "lite-stat-card-header", children: [_jsx("span", { className: "lite-stat-card-label", children: "Total Users" }), _jsx("span", { className: "lite-stat-card-icon", children: '\u{1F465}' })] }), _jsx("div", { className: "lite-stat-card-value", children: counts.users }), _jsx("div", { className: "lite-stat-card-change", children: "Registered accounts" })] }), _jsxs("div", { className: "lite-stat-card", children: [_jsxs("div", { className: "lite-stat-card-header", children: [_jsx("span", { className: "lite-stat-card-label", children: "Active Shares" }), _jsx("span", { className: "lite-stat-card-icon", children: '\u{1F517}' })] }), _jsx("div", { className: "lite-stat-card-value", children: counts.shares }), _jsx("div", { className: "lite-stat-card-change", children: "Shared file links" })] }), _jsxs("div", { className: "lite-stat-card", children: [_jsxs("div", { className: "lite-stat-card-header", children: [_jsx("span", { className: "lite-stat-card-label", children: "Trash Items" }), _jsx("span", { className: "lite-stat-card-icon", children: '\u{1F5D1}' })] }), _jsx("div", { className: "lite-stat-card-value", children: counts.trash }), _jsx("div", { className: "lite-stat-card-change", children: "Pending cleanup" })] }), _jsxs("div", { className: "lite-stat-card", children: [_jsxs("div", { className: "lite-stat-card-header", children: [_jsx("span", { className: "lite-stat-card-label", children: "Audit Entries" }), _jsx("span", { className: "lite-stat-card-icon", children: '\u{1F4CB}' })] }), _jsx("div", { className: "lite-stat-card-value", children: counts.audit }), _jsx("div", { className: "lite-stat-card-change", children: "Activity records" })] })] })] }), _jsx("div", { className: "lite-admin-tabs", children: ['users', 'groups', 'shares', 'audit', 'trash'].map(t => (_jsxs("button", { className: `lite-admin-tab ${tab === t ? 'active' : ''}`, onClick: () => setTab(t), children: [t.charAt(0).toUpperCase() + t.slice(1), _jsx("span", { className: "lite-admin-tab-count", children: t === 'users' ? counts.users : t === 'shares' ? counts.shares : t === 'trash' ? counts.trash : t === 'audit' ? counts.audit : '0' })] }, t))) }), _jsxs("div", { className: "lite-admin-content", children: [tab === 'users' && _jsx(UsersTab, { token: token, addToast: addToast, onUpdate: loadCounts }), tab === 'groups' && _jsx(GroupsTab, { token: token, addToast: addToast, onUpdate: loadCounts }), tab === 'shares' && _jsx(SharesTab, { token: token, addToast: addToast, onUpdate: loadCounts }), tab === 'audit' && _jsx(AuditTab, { token: token, addToast: addToast, onUpdate: loadCounts }), tab === 'trash' && _jsx(TrashTab, { token: token, addToast: addToast, onUpdate: loadCounts })] })] }));
}
function UsersTab({ token, addToast, onUpdate }) {
    const [users, setUsers] = useState([]);
    const [showCreate, setShowCreate] = useState(false);
    const [showPassword, setShowPassword] = useState(null);
    const [loading, setLoading] = useState(true);
    const load = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/api/users`, { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success)
                setUsers(json.data);
        }
        catch { /* ignore */ }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => { load(); }, []);
    const createUser = async (username, email, password, role) => {
        try {
            const res = await fetch(`${API}/api/users`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ username, email, password, role }),
            });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'User "' + username + '" created');
                load();
                onUpdate();
                setShowCreate(false);
            }
            else
                addToast('error', json.error?.message || 'Failed to create user');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const deleteUser = async (id, name) => {
        if (!confirm('Delete user "' + name + '"? This cannot be undone.'))
            return;
        try {
            const res = await fetch(`${API}/api/users/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'User deleted');
                load();
                onUpdate();
            }
            else
                addToast('error', json.error?.message || 'Failed to delete');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const changePassword = async (id, password) => {
        try {
            const res = await fetch(`${API}/api/users/${id}/password`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ password }),
            });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Password updated');
                setShowPassword(null);
            }
            else
                addToast('error', json.error?.message || 'Failed to change password');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    if (loading) {
        return _jsx("div", { className: "lite-admin-card", children: _jsx("div", { className: "lite-admin-card-body", style: { padding: 20 }, children: [1, 2, 3, 4].map(i => _jsx("div", { className: "lite-skeleton", style: { height: 40, marginBottom: 8 } }, i)) }) });
    }
    return (_jsxs("div", { className: "lite-admin-card", children: [_jsxs("div", { className: "lite-admin-card-header", children: [_jsxs("span", { className: "lite-admin-card-title", children: ['\u{1F465}', " Users (", users.length, ")"] }), _jsx("button", { className: "lite-btn lite-btn-primary lite-btn-sm", onClick: () => setShowCreate(true), children: "+ Add User" })] }), _jsx("div", { className: "lite-admin-card-body", children: users.length === 0 ? (_jsx("div", { className: "lite-table-empty", children: "No users found. Create your first user." })) : (_jsxs("table", { className: "lite-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Username" }), _jsx("th", { children: "Email" }), _jsx("th", { children: "Role" }), _jsx("th", { style: { width: 160 }, children: "Actions" })] }) }), _jsx("tbody", { children: users.map(u => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("strong", { children: u.username }) }), _jsx("td", { style: { color: 'var(--text-secondary)' }, children: u.email || '\u2014' }), _jsx("td", { children: _jsx("span", { className: `lite-badge ${u.role === 'admin' ? 'lite-badge-admin' : u.role === 'guest' ? 'lite-badge-guest' : 'lite-badge-user'}`, children: u.role }) }), _jsx("td", { children: _jsxs("div", { className: "lite-actions", children: [_jsx("button", { className: "lite-btn lite-btn-sm", onClick: () => setShowPassword(u.id), children: "Password" }), _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: () => deleteUser(u.id, u.username), children: "Delete" })] }) })] }, u.id))) })] })) }), showCreate && _jsx(CreateUserModal, { onConfirm: createUser, onCancel: () => setShowCreate(false) }), showPassword && _jsx(ChangePasswordModal, { onConfirm: (pw) => changePassword(showPassword, pw), onCancel: () => setShowPassword(null) })] }));
}
function CreateUserModal({ onConfirm, onCancel }) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('user');
    return (_jsx("div", { className: "lite-modal-overlay", onClick: onCancel, children: _jsxs("div", { className: "lite-modal", onClick: e => e.stopPropagation(), children: [_jsx("div", { className: "lite-modal-header", children: "Create User" }), _jsxs("div", { className: "lite-modal-body", children: [_jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Username" }), _jsx("input", { className: "lite-form-input", value: username, onChange: e => setUsername(e.target.value) })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Email" }), _jsx("input", { className: "lite-form-input", type: "email", value: email, onChange: e => setEmail(e.target.value) })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Password" }), _jsx("input", { className: "lite-form-input", type: "password", value: password, onChange: e => setPassword(e.target.value) })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Role" }), _jsxs("select", { className: "lite-form-select", value: role, onChange: e => setRole(e.target.value), children: [_jsx("option", { value: "user", children: "User" }), _jsx("option", { value: "admin", children: "Admin" }), _jsx("option", { value: "guest", children: "Guest" })] })] })] }), _jsxs("div", { className: "lite-modal-footer", children: [_jsx("button", { className: "lite-btn", onClick: onCancel, children: "Cancel" }), _jsx("button", { className: "lite-btn lite-btn-primary", onClick: () => onConfirm(username, email, password, role), disabled: !username || !password, children: "Create" })] })] }) }));
}
function ChangePasswordModal({ onConfirm, onCancel }) {
    const [pw, setPw] = useState('');
    return (_jsx("div", { className: "lite-modal-overlay", onClick: onCancel, children: _jsxs("div", { className: "lite-modal", onClick: e => e.stopPropagation(), children: [_jsx("div", { className: "lite-modal-header", children: "Change Password" }), _jsx("div", { className: "lite-modal-body", children: _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "New Password" }), _jsx("input", { className: "lite-form-input", type: "password", value: pw, onChange: e => setPw(e.target.value), autoFocus: true, onKeyDown: e => e.key === 'Enter' && pw && onConfirm(pw) })] }) }), _jsxs("div", { className: "lite-modal-footer", children: [_jsx("button", { className: "lite-btn", onClick: onCancel, children: "Cancel" }), _jsx("button", { className: "lite-btn lite-btn-primary", onClick: () => pw && onConfirm(pw), disabled: !pw, children: "Update" })] })] }) }));
}
function GroupsTab({ token, addToast, onUpdate }) {
    const [groups, setGroups] = useState([]);
    const [showCreate, setShowCreate] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const load = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/api/groups`, { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success)
                setGroups(json.data);
        }
        finally {
            setLoading(false);
        }
    };
    const loadMembers = async (id) => {
        try {
            const res = await fetch(`${API}/api/groups/${id}/members`, { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success)
                setMembers(json.data);
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    useEffect(() => { load(); }, []);
    const createGroup = async (name, desc) => {
        try {
            const res = await fetch(`${API}/api/groups`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ name, description: desc }),
            });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Group "' + name + '" created');
                load();
                onUpdate();
                setShowCreate(false);
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const deleteGroup = async (id, name) => {
        if (!confirm('Delete group "' + name + '"?'))
            return;
        try {
            const res = await fetch(`${API}/api/groups/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Group deleted');
                load();
                onUpdate();
                if (selectedGroup === id)
                    setSelectedGroup(null);
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const addMember = async (groupId, userId) => {
        try {
            const res = await fetch(`${API}/api/groups/${groupId}/members`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ user_id: userId }),
            });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Member added');
                loadMembers(groupId);
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const removeMember = async (groupId, userId, name) => {
        try {
            const res = await fetch(`${API}/api/groups/${groupId}/members/${userId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', name + ' removed');
                loadMembers(groupId);
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    if (loading) {
        return _jsx("div", { className: "lite-admin-card", children: _jsx("div", { className: "lite-admin-card-body", style: { padding: 20 }, children: [1, 2, 3].map(i => _jsx("div", { className: "lite-skeleton", style: { height: 40, marginBottom: 8 } }, i)) }) });
    }
    return (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: selectedGroup ? '1fr 1fr' : '1fr', gap: 16 }, children: [_jsxs("div", { className: "lite-admin-card", children: [_jsxs("div", { className: "lite-admin-card-header", children: [_jsxs("span", { className: "lite-admin-card-title", children: ['\u{1F465}', " Groups (", groups.length, ")"] }), _jsx("button", { className: "lite-btn lite-btn-primary lite-btn-sm", onClick: () => setShowCreate(true), children: "+ Add Group" })] }), _jsx("div", { className: "lite-admin-card-body", children: groups.length === 0 ? (_jsx("div", { className: "lite-table-empty", children: "No groups created yet." })) : (_jsxs("table", { className: "lite-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Name" }), _jsx("th", { children: "Description" }), _jsx("th", { style: { width: 100 }, children: "Actions" })] }) }), _jsx("tbody", { children: groups.map(g => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { style: { border: 'none', background: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }, onClick: () => { setSelectedGroup(g.id); loadMembers(g.id); }, children: g.name }) }), _jsx("td", { style: { color: 'var(--text-secondary)' }, children: g.description || '\u2014' }), _jsx("td", { children: _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: () => deleteGroup(g.id, g.name), children: "Delete" }) })] }, g.id))) })] })) })] }), selectedGroup && (_jsxs("div", { className: "lite-admin-card", children: [_jsxs("div", { className: "lite-admin-card-header", children: [_jsxs("span", { className: "lite-admin-card-title", children: ['\u{1F465}', " Members"] }), _jsx(AddMemberModal, { groupId: selectedGroup, onConfirm: addMember })] }), _jsx("div", { className: "lite-admin-card-body", children: members.length === 0 ? (_jsx("div", { className: "lite-table-empty", children: "No members in this group." })) : (_jsxs("table", { className: "lite-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Username" }), _jsx("th", { children: "Role" }), _jsx("th", { style: { width: 100 }, children: "Actions" })] }) }), _jsx("tbody", { children: members.map(m => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("strong", { children: m.username }) }), _jsx("td", { children: _jsx("span", { className: `lite-badge ${m.role === 'admin' ? 'lite-badge-admin' : 'lite-badge-user'}`, children: m.role }) }), _jsx("td", { children: _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: () => removeMember(selectedGroup, m.user_id, m.username), children: "Remove" }) })] }, m.user_id))) })] })) })] })), showCreate && (_jsx("div", { className: "lite-modal-overlay", onClick: () => setShowCreate(false), children: _jsxs("div", { className: "lite-modal", onClick: e => e.stopPropagation(), children: [_jsx("div", { className: "lite-modal-header", children: "Create Group" }), _jsx("div", { className: "lite-modal-body", children: _jsx(CreateGroupForm, { onConfirm: createGroup, onCancel: () => setShowCreate(false) }) })] }) }))] }));
}
function CreateGroupForm({ onConfirm, onCancel }) {
    const [name, setName] = useState('');
    const [desc, setDesc] = useState('');
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Name" }), _jsx("input", { className: "lite-form-input", value: name, onChange: e => setName(e.target.value) })] }), _jsxs("div", { className: "lite-form-group", children: [_jsx("label", { className: "lite-form-label", children: "Description" }), _jsx("input", { className: "lite-form-input", value: desc, onChange: e => setDesc(e.target.value) })] }), _jsxs("div", { className: "lite-modal-footer", style: { padding: 0, border: 'none', marginTop: 16 }, children: [_jsx("button", { className: "lite-btn", onClick: onCancel, children: "Cancel" }), _jsx("button", { className: "lite-btn lite-btn-primary", onClick: () => onConfirm(name, desc), disabled: !name, children: "Create" })] })] }));
}
function AddMemberModal({ groupId, onConfirm }) {
    const [userId, setUserId] = useState('');
    return (_jsxs("div", { style: { display: 'flex', gap: 4 }, children: [_jsx("input", { className: "lite-form-input", placeholder: "User ID...", value: userId, onChange: e => setUserId(e.target.value), style: { flex: 1 } }), _jsx("button", { className: "lite-btn lite-btn-primary lite-btn-sm", onClick: () => userId && onConfirm(groupId, userId), disabled: !userId, children: "Add" })] }));
}
function SharesTab({ token, addToast, onUpdate }) {
    const [shares, setShares] = useState([]);
    const [loading, setLoading] = useState(true);
    const load = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/api/shares`, { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success)
                setShares(json.data);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => { load(); }, []);
    const deleteShare = async (id, path) => {
        if (!confirm('Delete share for "' + path + '"?'))
            return;
        try {
            const res = await fetch(`${API}/api/shares/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Share deleted');
                load();
                onUpdate();
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const copyLink = (shareToken) => {
        const url = `${window.location.origin}/api/public/shares/${shareToken}/download`;
        navigator.clipboard.writeText(url).then(() => addToast('success', 'Link copied!'));
    };
    if (loading) {
        return _jsx("div", { className: "lite-admin-card", children: _jsx("div", { className: "lite-admin-card-body", style: { padding: 20 }, children: [1, 2, 3].map(i => _jsx("div", { className: "lite-skeleton", style: { height: 40, marginBottom: 8 } }, i)) }) });
    }
    return (_jsxs("div", { className: "lite-admin-card", children: [_jsx("div", { className: "lite-admin-card-header", children: _jsxs("span", { className: "lite-admin-card-title", children: ['\u{1F517}', " Active Shares (", shares.length, ")"] }) }), _jsx("div", { className: "lite-admin-card-body", children: shares.length === 0 ? (_jsx("div", { className: "lite-table-empty", children: "No active shares. Share files from the file explorer." })) : (_jsxs("table", { className: "lite-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Path" }), _jsx("th", { children: "Token" }), _jsx("th", { children: "Protected" }), _jsx("th", { children: "Downloads" }), _jsx("th", { children: "Expires" }), _jsx("th", { children: "Max DL" }), _jsx("th", { style: { width: 140 }, children: "Actions" })] }) }), _jsx("tbody", { children: shares.map(s => (_jsxs("tr", { children: [_jsx("td", { style: { maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: s.virtual_path, children: s.virtual_path }), _jsx("td", { children: _jsxs("code", { style: { fontSize: 11, background: 'var(--bg-secondary)', padding: '2px 6px', borderRadius: 4 }, children: [s.token.slice(0, 10), "..."] }) }), _jsx("td", { children: s.password ? _jsx("span", { className: "lite-badge lite-badge-warning", children: "Protected" }) : _jsx("span", { className: "lite-badge lite-badge-success", children: "Public" }) }), _jsxs("td", { children: [_jsx("strong", { children: s.download_count }), s.max_downloads ? ` / ${s.max_downloads}` : ''] }), _jsx("td", { style: { fontSize: 12 }, children: s.expires_at ? new Date(s.expires_at).toLocaleDateString() : _jsx("span", { className: "lite-badge lite-badge-info", children: "Never" }) }), _jsx("td", { children: s.max_downloads ?? '\u221E' }), _jsx("td", { children: _jsxs("div", { className: "lite-actions", children: [_jsx("button", { className: "lite-btn lite-btn-sm", onClick: () => copyLink(s.token), children: "Copy" }), _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: () => deleteShare(s.id, s.virtual_path), children: "Delete" })] }) })] }, s.id))) })] })) })] }));
}
function AuditTab({ token, addToast, onUpdate }) {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const load = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/api/audit`, { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success)
                setLogs(json.data);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => { load(); }, []);
    const clear = async () => {
        if (!confirm('Clear all audit logs? This cannot be undone.'))
            return;
        try {
            const res = await fetch(`${API}/api/audit`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Audit logs cleared');
                load();
                onUpdate();
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    if (loading) {
        return _jsx("div", { className: "lite-admin-card", children: _jsx("div", { className: "lite-admin-card-body", style: { padding: 20 }, children: [1, 2, 3, 4, 5].map(i => _jsx("div", { className: "lite-skeleton", style: { height: 36, marginBottom: 6 } }, i)) }) });
    }
    return (_jsxs("div", { className: "lite-admin-card", children: [_jsxs("div", { className: "lite-admin-card-header", children: [_jsxs("span", { className: "lite-admin-card-title", children: ['\u{1F4CB}', " Audit Logs (", logs.length, ")"] }), _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: clear, disabled: logs.length === 0, children: "Clear All" })] }), _jsx("div", { className: "lite-admin-card-body", children: logs.length === 0 ? (_jsx("div", { className: "lite-table-empty", children: "No audit logs recorded yet." })) : (_jsxs("table", { className: "lite-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Action" }), _jsx("th", { children: "User" }), _jsx("th", { children: "Resource" }), _jsx("th", { children: "IP" }), _jsx("th", { children: "Date" })] }) }), _jsx("tbody", { children: logs.map(l => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("span", { className: `lite-badge ${l.action === 'login' ? 'lite-badge-success' : l.action === 'delete' ? 'lite-badge-danger' : l.action === 'upload' ? 'lite-badge-primary' : l.action === 'admin_action' ? 'lite-badge-warning' : 'lite-badge-info'}`, children: l.action }) }), _jsx("td", { style: { fontFamily: 'var(--font-mono)', fontSize: 12 }, children: l.user_id ? l.user_id.slice(0, 8) : 'anonymous' }), _jsx("td", { style: { color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: l.resource || '\u2014' }), _jsx("td", { style: { fontSize: 11, color: 'var(--text-secondary)' }, children: l.ip_address || '\u2014' }), _jsx("td", { style: { fontSize: 12 }, children: formatDate(l.created_at) })] }, l.id))) })] })) })] }));
}
function TrashTab({ token, addToast, onUpdate }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const load = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/api/trash`, { headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success)
                setItems(json.data);
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => { load(); }, []);
    const restore = async (id, path) => {
        try {
            const res = await fetch(`${API}/api/trash/restore`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ id }),
            });
            const json = await res.json();
            if (json.success) {
                addToast('success', '"' + path + '" restored');
                load();
                onUpdate();
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const permanentDelete = async (id, path) => {
        if (!confirm('Permanently delete "' + path + '"? This cannot be undone.'))
            return;
        try {
            const res = await fetch(`${API}/api/trash/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Permanently deleted');
                load();
                onUpdate();
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    const emptyTrash = async () => {
        if (!confirm('Empty all trash? This permanently deletes all items and cannot be undone.'))
            return;
        try {
            const res = await fetch(`${API}/api/trash`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            const json = await res.json();
            if (json.success) {
                addToast('success', 'Trash emptied');
                load();
                onUpdate();
            }
            else
                addToast('error', json.error?.message || 'Failed');
        }
        catch {
            addToast('error', 'Network error');
        }
    };
    if (loading) {
        return _jsx("div", { className: "lite-admin-card", children: _jsx("div", { className: "lite-admin-card-body", style: { padding: 20 }, children: [1, 2, 3].map(i => _jsx("div", { className: "lite-skeleton", style: { height: 40, marginBottom: 8 } }, i)) }) });
    }
    return (_jsxs("div", { className: "lite-admin-card", children: [_jsxs("div", { className: "lite-admin-card-header", children: [_jsxs("span", { className: "lite-admin-card-title", children: ['\u{1F5D1}', " Trash (", items.length, ")"] }), _jsxs("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: emptyTrash, disabled: items.length === 0, children: ['\u{1F5D1}', " Empty Trash"] })] }), _jsx("div", { className: "lite-admin-card-body", children: items.length === 0 ? (_jsxs("div", { className: "lite-table-empty", children: [_jsx("div", { style: { fontSize: 40, marginBottom: 8, opacity: 0.3 }, children: '\u{1F5D1}' }), _jsx("div", { children: "Trash is empty" })] })) : (_jsxs("table", { className: "lite-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Original Path" }), _jsx("th", { children: "Deleted" }), _jsx("th", { style: { width: 180 }, children: "Actions" })] }) }), _jsx("tbody", { children: items.map(i => (_jsxs("tr", { children: [_jsx("td", { style: { maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: i.original_path, children: i.original_path }), _jsx("td", { style: { fontSize: 12 }, children: formatDate(i.deleted_at) }), _jsx("td", { children: _jsxs("div", { className: "lite-actions", children: [_jsx("button", { className: "lite-btn lite-btn-sm lite-btn-success", onClick: () => restore(i.id, i.original_path), children: "Restore" }), _jsx("button", { className: "lite-btn lite-btn-sm lite-btn-danger", onClick: () => permanentDelete(i.id, i.original_path), children: "Delete Forever" })] }) })] }, i.id))) })] })) })] }));
}
