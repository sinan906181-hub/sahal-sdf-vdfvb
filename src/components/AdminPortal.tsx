import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Check,
  Compass,
  Eye,
  EyeOff,
  Film,
  Globe,
  Home,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Mail,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type {
  AnimationIntensity,
  GradientStyle,
  HeroAnimationStyle,
  HeroBackgroundStyle,
  MediaAsset,
  PortfolioData,
  ProjectItem,
  ProjectLayoutType,
  ServiceIconKey,
  ServiceItem,
  SkillCategory,
  SkillItem,
} from '../types/portfolio.ts';
import { SafeImage } from './SafeImage.tsx';
import { apiUrl, parseJsonSafe, type ApiUser, type ManagedUser } from '../lib/api.ts';

interface AdminPortalProps {
  isOpen: boolean;
  data: PortfolioData;
  onClose: () => void;
  onDataUpdated: (next: PortfolioData) => void;
  onPreviewLive: (draft: PortfolioData) => void;
}

type AdminSection =
  | 'OVERVIEW'
  | 'HOME'
  | 'ABOUT'
  | 'SKILLS'
  | 'SERVICES'
  | 'PORTFOLIO'
  | 'CONTACT'
  | 'MEDIA'
  | 'LINKS'
  | 'NAVIGATION'
  | 'THEME'
  | 'ANIMATIONS'
  | 'SETTINGS';

const SIDEBAR_ITEMS: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'OVERVIEW', label: 'Overview', icon: LayoutDashboard },
  { id: 'HOME', label: 'Home & Hero', icon: Home },
  { id: 'ABOUT', label: 'About', icon: User },
  { id: 'SKILLS', label: 'Skills', icon: Zap },
  { id: 'SERVICES', label: 'Services', icon: Wrench },
  { id: 'PORTFOLIO', label: 'Portfolio', icon: Briefcase },
  { id: 'CONTACT', label: 'Contact', icon: Mail },
  { id: 'MEDIA', label: 'Media Library', icon: ImageIcon },
  { id: 'LINKS', label: 'Links & URLs', icon: Link2 },
  { id: 'NAVIGATION', label: 'Navigation', icon: Compass },
  { id: 'THEME', label: 'Colors & Theme', icon: Palette },
  { id: 'ANIMATIONS', label: 'Animations', icon: Sparkles },
  { id: 'SETTINGS', label: 'Site Settings', icon: Settings },
];

function swapItems<T>(arr: T[], idxA: number, idxB: number): T[] {
  if (idxA < 0 || idxB < 0 || idxA >= arr.length || idxB >= arr.length) return arr;
  const copy = [...arr];
  const temp = copy[idxA];
  copy[idxA] = copy[idxB];
  copy[idxB] = temp;
  return copy;
}

export function AdminPortal({
  isOpen,
  data,
  onClose,
  onDataUpdated,
  onPreviewLive,
}: AdminPortalProps) {
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [envManaged, setEnvManaged] = useState<boolean>(false);
  const [storageLabel, setStorageLabel] = useState<string>('');
  const [storagePersistent, setStoragePersistent] = useState<boolean>(true);
  const [serverOffline, setServerOffline] = useState<boolean>(false);
  const [checkingStatus, setCheckingStatus] = useState<boolean>(false);
  const [username, setUsername] = useState('');
  const [showUsernameField, setShowUsernameField] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [usersSuccess, setUsersSuccess] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState('');
  const [newUserDisplayName, setNewUserDisplayName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'editor'>('editor');
  const [resetPwUserId, setResetPwUserId] = useState<string | null>(null);
  const [resetPwValue, setResetPwValue] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminSection>('OVERVIEW');
  const [draft, setDraft] = useState<PortfolioData>(data);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);

  const mediaUploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(data);
  }, [data]);

  const loadUsers = async (authToken: string) => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await fetch(apiUrl('/api/admin/users'), {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      const json = await parseJsonSafe<{ users?: ManagedUser[]; error?: string }>(res);
      if (!res.ok || !json?.users) {
        setUsersError(json?.error || 'Could not load user accounts');
        return;
      }
      setManagedUsers(json.users);
    } catch {
      setUsersError('Network error while loading user accounts');
    } finally {
      setUsersLoading(false);
    }
  };

  const checkAdminStatus = async () => {
    setCheckingStatus(true);
    setAuthError(null);
    try {
      const res = await fetch(apiUrl('/api/admin/status'), { cache: 'no-store' });
      const json = await parseJsonSafe<{
        configured: boolean;
        envManaged?: boolean;
        storageLabel?: string;
        persistent?: boolean;
      }>(res);
      if (!res.ok || !json || typeof json.configured !== 'boolean') {
        setServerOffline(true);
        setConfigured(null);
        return;
      }
      setServerOffline(false);
      setConfigured(Boolean(json.configured));
      setEnvManaged(Boolean(json.envManaged));
      if (json.storageLabel) setStorageLabel(json.storageLabel);
      if (typeof json.persistent === 'boolean') setStoragePersistent(json.persistent);
    } catch {
      setServerOffline(true);
      setConfigured(null);
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setPwError(null);
    setPwSuccess(null);
    setUsersError(null);
    setUsersSuccess(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    void checkAdminStatus();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !token || currentUser?.role !== 'admin') return;
    if (activeTab === 'SETTINGS') {
      void loadUsers(token);
    }
  }, [isOpen, token, activeTab, currentUser?.role]);

  if (!isOpen) {
    return null;
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    const endpoint = configured === false ? '/api/admin/claim' : '/api/admin/login';

    try {
      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: showUsernameField ? username.trim() || undefined : undefined,
          password,
        }),
      });
      const json = await parseJsonSafe<{ token?: string; user?: ApiUser; error?: string }>(res);
      if (!json) {
        setServerOffline(true);
        setAuthError(
          'Backend API is unavailable on this deployment. Check Vercel API deployment or retry once online.'
        );
      } else if (!res.ok || !json.token) {
        setAuthError(json.error || 'Authentication failed');
      } else {
        setServerOffline(false);
        setToken(json.token);
        setCurrentUser(json.user || null);
        setConfigured(true);
        setPassword('');
        setUsername('');
        setShowUsernameField(false);
      }
    } catch {
      setServerOffline(true);
      setAuthError('Unable to connect to the backend API server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const res = await fetch(apiUrl('/api/portfolio'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const json = await parseJsonSafe<PortfolioData & { error?: string }>(res);
      if (!res.ok || !json) {
        if (res.status === 401) {
          setToken(null);
          setCurrentUser(null);
        }
        setSaveError(json?.error || 'Failed to save portfolio');
      } else {
        onDataUpdated(json);
        setDraft(json);
        setSaveMessage('All changes published live');
        setTimeout(() => setSaveMessage(null), 3500);
      }
    } catch {
      setSaveError('Network error while saving');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!token) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await fetch(apiUrl('/api/portfolio/reset'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await parseJsonSafe<PortfolioData & { error?: string }>(res);
      if (!res.ok || !json) {
        if (res.status === 401) {
          setToken(null);
          setCurrentUser(null);
        }
        setSaveError(json?.error || 'Failed to reset');
      } else {
        onDataUpdated(json);
        setDraft(json);
        setConfirmReset(false);
        setSaveMessage('Restored default MUHAMMED SAHAL K configuration');
        setTimeout(() => setSaveMessage(null), 3500);
      }
    } catch {
      setSaveError('Network error while resetting');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPassword.length < 4) {
      setPwError('New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setPwError('Choose a new password different from your current password.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch(apiUrl('/api/admin/change-password'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await parseJsonSafe<{ updated?: boolean; token?: string; error?: string }>(res);
      if (!res.ok || !json?.token) {
        if (res.status === 401 && json?.error === 'Invalid or expired session') {
          setToken(null);
          setCurrentUser(null);
        }
        setPwError(json?.error || 'Failed to update password');
      } else {
        setToken(json.token);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setPwSuccess('Admin password updated successfully. Older sessions have been signed out.');
        setSaveMessage('Admin password changed successfully');
        setTimeout(() => setSaveMessage(null), 3500);
      }
    } catch {
      setPwError('Network error while updating password');
    } finally {
      setPwLoading(false);
    }
  };

  const uploadMediaFile = async (
    file: File,
    targetKey: string,
    onUploaded?: (asset: MediaAsset) => void
  ) => {
    if (!token) return;
    setUploadingTarget(targetKey);
    setSaveError(null);

    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch(apiUrl('/api/media/upload'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      });
      const json = await parseJsonSafe<MediaAsset & { error?: string }>(res);
      if (!res.ok || !json?.url) {
        setSaveError(json?.error || 'Upload failed');
        return;
      }

      setDraft((prev) => ({
        ...prev,
        mediaLibrary: [json, ...prev.mediaLibrary],
      }));
      if (onUploaded) {
        onUploaded(json);
      }
      setSaveMessage(`Uploaded ${json.name}`);
      setTimeout(() => setSaveMessage(null), 3000);
    } catch {
      setSaveError('Failed to upload media file');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleDeleteMediaAsset = async (asset: MediaAsset) => {
    if (token && (asset.url.startsWith('/uploads/') || asset.url.startsWith('/api/media/file/'))) {
      const filename = asset.url.replace('/uploads/', '').replace('/api/media/file/', '');
      await fetch(apiUrl(`/api/media/${encodeURIComponent(filename)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
    }
    setDraft((prev) => ({
      ...prev,
      mediaLibrary: prev.mediaLibrary.filter((m) => m.id !== asset.id),
    }));
    setConfirmDeleteId(null);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setUsersError(null);
    setUsersSuccess(null);
    setUsersLoading(true);
    try {
      const res = await fetch(apiUrl('/api/admin/users'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: newUserName.trim(),
          displayName: newUserDisplayName.trim() || newUserName.trim(),
          password: newUserPassword,
          role: newUserRole,
        }),
      });
      const json = await parseJsonSafe<{ user?: ManagedUser; error?: string }>(res);
      if (!res.ok || !json?.user) {
        setUsersError(json?.error || 'Failed to create user');
      } else {
        setManagedUsers((prev) => [...prev, json.user!]);
        setNewUserName('');
        setNewUserDisplayName('');
        setNewUserPassword('');
        setNewUserRole('editor');
        setUsersSuccess(`Created user "${json.user.username}" (${json.user.role}).`);
      }
    } catch {
      setUsersError('Network error while creating user');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleUpdateUser = async (
    id: string,
    patch: Partial<{ role: 'admin' | 'editor'; active: boolean; password: string }>
  ) => {
    if (!token) return;
    setUsersError(null);
    setUsersSuccess(null);
    try {
      const res = await fetch(apiUrl(`/api/admin/users/${encodeURIComponent(id)}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const json = await parseJsonSafe<{ user?: ManagedUser; error?: string }>(res);
      if (!res.ok || !json?.user) {
        setUsersError(json?.error || 'Failed to update user');
        return;
      }
      setManagedUsers((prev) => prev.map((u) => (u.id === id ? json.user! : u)));
      setResetPwUserId(null);
      setResetPwValue('');
      setUsersSuccess(`Updated user "${json.user.username}".`);
    } catch {
      setUsersError('Network error while updating user');
    }
  };

  const handleDeleteUser = async (user: ManagedUser) => {
    if (!token) return;
    setUsersError(null);
    setUsersSuccess(null);
    try {
      const res = await fetch(apiUrl(`/api/admin/users/${encodeURIComponent(user.id)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await parseJsonSafe<{ deleted?: boolean; error?: string }>(res);
      if (!res.ok || !json?.deleted) {
        setUsersError(json?.error || 'Failed to delete user');
        return;
      }
      setManagedUsers((prev) => prev.filter((u) => u.id !== user.id));
      setUsersSuccess(`Removed user "${user.username}".`);
    } catch {
      setUsersError('Network error while deleting user');
    }
  };

  const handleAddSkill = () => {
    const newSkill: SkillItem = {
      id: `sk-${Date.now()}`,
      name: 'NEW SKILL',
      category: 'CODE',
      proficiency: 85,
      detail: 'Core discipline detail',
    };
    setDraft((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
  };

  const handleAddService = () => {
    const nextNum = String(draft.services.length + 1).padStart(2, '0');
    const newService: ServiceItem = {
      id: `srv-${Date.now()}`,
      number: nextNum,
      title: 'NEW SERVICE',
      description: 'Concise description of this capability.',
      deliverable: 'Studio Deliverable',
      icon: 'code',
    };
    setDraft((prev) => ({ ...prev, services: [...prev.services, newService] }));
  };

  const handleAddProject = () => {
    const nextNum = String(draft.projects.length + 1).padStart(2, '0');
    const newProject: ProjectItem = {
      id: `prj-${Date.now()}`,
      number: nextNum,
      title: 'NEW PROJECT',
      category: 'CREATIVE DEVELOPMENT',
      description: 'Project case study overview.',
      year: '2026',
      imageUrl: '',
      videoUrl: '',
      projectUrl: 'https://example.com',
      featured: false,
      layout: 'large',
      role: 'Lead Creative Developer',
      stack: 'React · TypeScript',
    };
    setDraft((prev) => ({ ...prev, projects: [newProject, ...prev.projects] }));
  };

  const inputClass =
    'w-full bg-[#000000] border border-[#B8FF00]/22 px-3.5 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#FFFFFF]/35 focus:outline-none focus:border-[#B8FF00]/50 transition-colors';
  const labelClass =
    'block font-mono text-[10px] tracking-[0.18em] text-[#FFFFFF]/68 mb-1.5 uppercase';

  return (
    <div
      className="fixed inset-0 z-[56] bg-[#000000]/92 backdrop-blur-xl flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Muhammed Sahal K Admin Dashboard"
    >
      <div className="w-full max-w-[1340px] bg-[#000000]/96 rounded-xl border border-[#B8FF00]/22 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] flex flex-col h-[94vh] overflow-hidden">
        {/* Top Control Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#B8FF00]/16 flex flex-wrap items-center justify-between gap-3 bg-[#000000]">
          <div className="flex flex-wrap items-center gap-3">
            <Lock className="w-4 h-4 text-[#FFFFFF]" />
            <span className="font-mono text-xs tracking-[0.18em] text-[#FFFFFF]">
              MUHAMMED SAHAL K · ADMIN CONTROL
            </span>
            {token && currentUser && (
              <span className="font-mono text-[10px] tracking-[0.12em] px-2.5 py-1 border border-[#B8FF00]/35 text-[#B8FF00] uppercase">
                {currentUser.username} · {currentUser.role}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {token && (
              <>
                <button
                  type="button"
                  onClick={() => onPreviewLive(draft)}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] px-3.5 py-2 border border-[#B8FF00]/22 text-[#FFFFFF] hover:border-[#B8FF00]/50 hover:text-[#B8FF00] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>PREVIEW WEBSITE</span>
                </button>

                {currentUser?.role === 'admin' && !confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] px-3.5 py-2 border border-[#B8FF00]/22 text-[#FFFFFF]/85 hover:border-[#B8FF00] hover:text-[#B8FF00] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>RESET CHANGES</span>
                  </button>
                ) : currentUser?.role === 'admin' ? (
                  <div className="flex items-center gap-1 border border-[#B8FF00]/45 bg-[#B8FF00]/[0.08] px-2 py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(data);
                        setConfirmReset(false);
                      }}
                      className="font-mono text-[10px] tracking-wider px-2 py-1 text-[#FFFFFF] hover:text-[#B8FF00] cursor-pointer"
                    >
                      DISCARD DRAFT
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      className="font-mono text-[10px] tracking-wider px-2 py-1 bg-[#B8FF00] text-[#000000] hover:bg-[#B8FF00]/90 cursor-pointer"
                    >
                      FACTORY RESET
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="font-mono text-[10px] px-1.5 py-1 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                    >
                      CANCEL
                    </button>
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 bg-[#B8FF00] text-[#000000] font-mono text-[11px] font-medium tracking-[0.16em] px-4 py-2 hover:bg-[#B8FF00]/90 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'SAVING...' : 'SAVE CHANGES'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setToken(null);
                    setCurrentUser(null);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] px-3 py-2 border border-[#B8FF00]/22 text-[#FFFFFF]/68 hover:text-[#B8FF00] transition-colors cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin portal"
              className="p-2 border border-[#B8FF00]/22 text-[#FFFFFF]/68 hover:text-[#B8FF00] hover:border-[#B8FF00]/50 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Auth Gate vs Dashboard Shell */}
        {!token ? (
          <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
            {serverOffline ? (
              <div className="w-full max-w-md border border-[#B8FF00]/28 bg-[#000000] p-6 sm:p-8 space-y-5">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.2em] text-[#B8FF00]">
                    BACKEND REQUIRED
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF]">
                    Admin Server Not Connected
                  </h2>
                  <p className="mt-2 text-xs text-[#FFFFFF]/72 leading-relaxed">
                    This site is running without the backend API server (common on static hosts like
                    Vercel). To sign in and save changes live, open your AI Studio preview or deploy
                    the Node server (<span className="font-mono text-[#B8FF00]">server.ts</span>) on
                    a server host.
                  </p>
                </div>

                {authError && (
                  <div className="border border-[#B8FF00]/45 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-xs text-[#FFFFFF]">
                    {authError}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => void checkAdminStatus()}
                    className="flex-1 bg-[#B8FF00] text-[#000000] font-mono text-xs font-medium tracking-[0.16em] py-3 hover:bg-[#B8FF00]/90 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {checkingStatus ? 'CHECKING...' : 'RETRY CONNECTION'}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-3 border border-[#B8FF00]/30 text-[#FFFFFF]/80 font-mono text-xs tracking-[0.14em] hover:border-[#B8FF00] hover:text-[#B8FF00] transition-colors cursor-pointer"
                  >
                    CLOSE
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleAuthSubmit}
                className="w-full max-w-md border border-[#B8FF00]/22 bg-[#000000] p-6 sm:p-8 space-y-6"
              >
                <div>
                  <p className="font-mono text-[11px] tracking-[0.2em] text-[#FFFFFF]">
                    {configured === false ? 'FIRST-RUN ADMIN INITIALIZATION' : 'RESTRICTED ACCESS'}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#FFFFFF]">
                    {configured === false ? 'Set Up Admin Password' : 'Admin Login'}
                  </h2>
                  <p className="mt-2 text-xs text-[#FFFFFF]/68 leading-relaxed">
                    {configured === false
                      ? 'Initialize your server-hashed admin password once to lock configuration.'
                      : showUsernameField
                      ? 'Sign in with your user account username and password.'
                      : 'Enter your password to access website, media, theme, and portfolio controls.'}
                  </p>
                </div>

                {!storagePersistent && (
                  <div className="border border-[#B8FF00]/45 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-[11px] text-[#FFFFFF]/90 leading-relaxed">
                    Temporary serverless storage is active. Set{' '}
                    <span className="font-mono text-[#B8FF00]">DATABASE_URL</span> (PostgreSQL) or{' '}
                    <span className="font-mono text-[#B8FF00]">UPSTASH_REDIS_REST_URL</span> in
                    Vercel Environment Variables for permanent storage.
                  </div>
                )}

                {authError && (
                  <div className="border border-[#B8FF00]/45 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-xs text-[#FFFFFF]">
                    {authError}
                  </div>
                )}

                {showUsernameField && configured !== false && (
                  <div>
                    <label htmlFor="admin-username" className={labelClass}>
                      USERNAME OR EMAIL
                    </label>
                    <input
                      id="admin-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin or you@domain.com"
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="admin-password" className={labelClass}>
                    PASSWORD
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete={configured === false ? 'new-password' : 'current-password'}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading || checkingStatus}
                  className="w-full bg-[#B8FF00] text-[#000000] font-mono text-xs font-medium tracking-[0.18em] py-3.5 hover:bg-[#B8FF00]/90 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {checkingStatus
                    ? 'CONNECTING...'
                    : authLoading
                    ? 'VERIFYING...'
                    : configured === false
                    ? 'INITIALIZE & ENTER DASHBOARD'
                    : 'UNLOCK DASHBOARD'}
                </button>

                {configured !== false && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUsernameField((prev) => !prev);
                        setUsername('');
                        setAuthError(null);
                      }}
                      className="font-mono text-[10px] tracking-[0.14em] text-[#FFFFFF]/50 hover:text-[#B8FF00] transition-colors cursor-pointer"
                    >
                      {showUsernameField ? 'USE PASSWORD ONLY' : 'USER ACCOUNT SIGN-IN'}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Sidebar Navigation */}
            <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-[#B8FF00]/16 bg-[#000000] overflow-x-auto lg:overflow-y-auto">
              <nav className="flex lg:flex-col p-2 gap-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 text-left font-mono text-[11px] tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#B8FF00] text-[#000000] font-medium'
                          : 'text-[#FFFFFF]/68 hover:text-[#B8FF00] hover:bg-[#B8FF00]/[0.08]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label.toUpperCase()}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Main Workspace */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              {(saveMessage || saveError) && (
                <div
                  className={`px-6 py-2.5 border-b border-[#B8FF00]/16 font-mono text-xs flex items-center justify-between ${
                    saveError
                      ? 'bg-[#B8FF00]/[0.08] text-[#FFFFFF]'
                      : 'bg-[#B8FF00]/[0.08] text-[#FFFFFF]'
                  }`}
                >
                  <span>{saveError || saveMessage}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveMessage(null);
                      setSaveError(null);
                    }}
                    className="text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
                {/* 0. OVERVIEW */}
                {activeTab === 'OVERVIEW' && (
                  <div className="space-y-6">
                    <div>
                      <p className="font-mono text-[11px] tracking-[0.18em] text-[#FFFFFF]">
                        DASHBOARD OVERVIEW
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-[#FFFFFF]">
                        {draft.brandName} — Live Site Control
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {[
                        { label: 'TOTAL PROJECTS', value: draft.projects.length, tab: 'PORTFOLIO' as AdminSection },
                        {
                          label: 'FEATURED WORK',
                          value: draft.projects.filter((p) => p.featured).length,
                          tab: 'PORTFOLIO' as AdminSection,
                        },
                        { label: 'SKILLS LISTED', value: draft.skills.length, tab: 'SKILLS' as AdminSection },
                        { label: 'SERVICES', value: draft.services.length, tab: 'SERVICES' as AdminSection },
                        { label: 'MEDIA ASSETS', value: draft.mediaLibrary.length, tab: 'MEDIA' as AdminSection },
                        {
                          label: 'ACTIVE SECTIONS',
                          value: draft.navigation.filter((n) => n.enabled).length,
                          tab: 'NAVIGATION' as AdminSection,
                        },
                      ].map((card) => (
                        <button
                          key={card.label}
                          type="button"
                          onClick={() => setActiveTab(card.tab)}
                          className="border border-[#B8FF00]/16 bg-[#000000] hover:border-[#B8FF00]/50 p-5 text-left transition-colors cursor-pointer"
                        >
                          <span className="block font-mono text-[10px] tracking-[0.18em] text-[#FFFFFF]/68">
                            {card.label}
                          </span>
                          <span className="mt-2 block font-display text-3xl font-extrabold text-[#FFFFFF] tabular-nums">
                            {card.value}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="border border-[#B8FF00]/16 bg-[#000000] p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs text-[#FFFFFF]">QUICK ACTIONS</p>
                        <p className="mt-1 text-xs text-[#FFFFFF]/68">
                          Jump straight to adding projects, uploading media, or adjusting theme accents.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            handleAddProject();
                            setActiveTab('PORTFOLIO');
                          }}
                          className="inline-flex items-center gap-1.5 bg-[#B8FF00] text-[#000000] font-mono text-[11px] font-medium px-3.5 py-2 hover:bg-[#B8FF00]/90 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>ADD PROJECT</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('MEDIA')}
                          className="inline-flex items-center gap-1.5 border border-[#B8FF00]/22 text-[#FFFFFF] font-mono text-[11px] px-3.5 py-2 hover:border-[#B8FF00]/50 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>UPLOAD MEDIA</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('SETTINGS')}
                          className="inline-flex items-center gap-1.5 border border-[#B8FF00]/22 text-[#FFFFFF] font-mono text-[11px] px-3.5 py-2 hover:border-[#B8FF00]/50 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>CHANGE PASSWORD</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 1. HOME */}
                {activeTab === 'HOME' && (
                  <div className="space-y-6">
                    <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">Home &amp; Hero Controls</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>MAIN NAME / BRAND WORDMARK</label>
                        <input
                          type="text"
                          value={draft.brandName}
                          onChange={(e) => setDraft((p) => ({ ...p, brandName: e.target.value }))}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>HERO TITLE / ROLE LABEL</label>
                        <input
                          type="text"
                          value={draft.hero.label}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, hero: { ...p.hero, label: e.target.value } }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>FIRST NAME</label>
                        <input
                          type="text"
                          value={draft.hero.firstName}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, firstName: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>LAST NAME</label>
                        <input
                          type="text"
                          value={draft.hero.lastName}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, lastName: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelClass}>SUBTITLE / SUPPORTING HEADLINE</label>
                        <input
                          type="text"
                          value={draft.hero.supportingText}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, supportingText: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelClass}>HERO DESCRIPTION</label>
                        <textarea
                          rows={3}
                          value={draft.hero.description}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, description: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>CTA BUTTON TEXT</label>
                        <input
                          type="text"
                          value={draft.hero.ctaLabel}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, ctaLabel: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>CTA BUTTON URL (#work or https://...)</label>
                        <input
                          type="text"
                          value={draft.hero.ctaUrl}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, ctaUrl: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>HERO BACKGROUND STYLE</label>
                        <select
                          value={draft.hero.backgroundStyle}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: {
                                ...p.hero,
                                backgroundStyle: e.target.value as HeroBackgroundStyle,
                              },
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="grid">ARCHITECTURAL GRID</option>
                          <option value="radial">RADIAL LIGHT</option>
                          <option value="gradient">DIAGONAL GRADIENT</option>
                          <option value="minimal">MINIMAL SOLID</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>HERO ANIMATION</label>
                        <select
                          value={draft.hero.animationStyle}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: {
                                ...p.hero,
                                animationStyle: e.target.value as HeroAnimationStyle,
                              },
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="blur-rise">BLUR-TO-SHARP RISE</option>
                          <option value="slide-left">HORIZONTAL SLIDE</option>
                          <option value="scale-in">SCALE FOCUS</option>
                          <option value="none">NONE (INSTANT)</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>AVAILABILITY STATUS</label>
                        <input
                          type="text"
                          value={draft.hero.statusText}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, statusText: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>YEAR</label>
                        <input
                          type="text"
                          value={draft.hero.year}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, year: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end border border-[#B8FF00]/16 p-4 bg-[#000000]">
                        <div className="sm:col-span-3 aspect-[4/3] bg-[#000000] border border-[#B8FF00]/16 overflow-hidden">
                          <SafeImage
                            src={draft.hero.portraitUrl}
                            alt="Hero preview"
                            className="w-full h-full object-cover"
                            fallbackLabel="HERO"
                          />
                        </div>
                        <div className="sm:col-span-9 space-y-3">
                          <div>
                            <label className={labelClass}>HERO IMAGE URL</label>
                            <input
                              type="text"
                              value={draft.hero.portraitUrl}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  hero: { ...p.hero, portraitUrl: e.target.value },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 border border-[#B8FF00]/22 px-3 py-2 font-mono text-[11px] text-[#FFFFFF] hover:border-[#B8FF00]/50 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingTarget === 'hero' ? 'UPLOADING...' : 'UPLOAD HERO IMAGE'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    uploadMediaFile(file, 'hero', (asset) => {
                                      setDraft((p) => ({
                                        ...p,
                                        hero: { ...p.hero, portraitUrl: asset.url },
                                      }));
                                    });
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. ABOUT */}
                {activeTab === 'ABOUT' && (
                  <div className="space-y-6">
                    <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">About Controls</h2>
                    <div className="space-y-4">
                      <div>
                        <label className={labelClass}>ABOUT HEADING LINES (ONE PER LINE)</label>
                        <textarea
                          rows={3}
                          value={draft.about.statementLines.join('\n')}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              about: { ...p.about, statementLines: e.target.value.split('\n') },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>ABOUT DESCRIPTION</label>
                        <textarea
                          rows={3}
                          value={draft.about.description}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              about: { ...p.about, description: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      {/* About Image */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end border border-[#B8FF00]/16 p-4 bg-[#000000]">
                        <div className="sm:col-span-3 aspect-[16/10] bg-[#000000] border border-[#B8FF00]/16 overflow-hidden">
                          <SafeImage
                            src={draft.about.imageUrl}
                            alt="About preview"
                            className="w-full h-full object-cover"
                            fallbackLabel="NO IMAGE"
                          />
                        </div>
                        <div className="sm:col-span-9 space-y-2">
                          <label className={labelClass}>ABOUT SECTION IMAGE URL (OPTIONAL)</label>
                          <input
                            type="text"
                            value={draft.about.imageUrl}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                about: { ...p.about, imageUrl: e.target.value },
                              }))
                            }
                            placeholder="Leave blank to hide image"
                            className={inputClass}
                          />
                          <div className="flex flex-wrap gap-2">
                            <label className="inline-flex items-center gap-1.5 border border-[#B8FF00]/22 px-3 py-1.5 font-mono text-[11px] text-[#FFFFFF] hover:border-[#B8FF00]/50 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingTarget === 'about' ? 'UPLOADING...' : 'UPLOAD ABOUT IMAGE'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    uploadMediaFile(file, 'about', (asset) => {
                                      setDraft((p) => ({
                                        ...p,
                                        about: { ...p.about, imageUrl: asset.url },
                                      }));
                                    });
                                  }
                                }}
                              />
                            </label>
                            {draft.about.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({ ...p, about: { ...p.about, imageUrl: '' } }))
                                }
                                className="font-mono text-[11px] px-3 py-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                              >
                                REMOVE IMAGE
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Info Blocks (Add / Remove / Edit) */}
                      <div className="space-y-3 pt-2 border-t border-[#B8FF00]/16">
                        <div className="flex items-center justify-between">
                          <span className={labelClass}>INFORMATION BLOCKS (LOCATION / FOCUS / STATUS)</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                about: {
                                  ...p.about,
                                  infoBlocks: [
                                    ...p.about.infoBlocks,
                                    {
                                      id: `ib-${Date.now()}`,
                                      label: 'NEW BLOCK',
                                      value: 'DETAIL VALUE',
                                      accent: false,
                                    },
                                  ],
                                },
                              }))
                            }
                            className="inline-flex items-center gap-1 bg-[#B8FF00] text-[#000000] font-mono text-[11px] px-3 py-1.5 hover:bg-[#B8FF00]/90 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>ADD BLOCK</span>
                          </button>
                        </div>
                        {draft.about.infoBlocks.map((block, idx) => (
                          <div
                            key={block.id}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end border border-[#B8FF00]/16 p-3.5 bg-[#000000]"
                          >
                            <div className="sm:col-span-4">
                              <label className={labelClass}>LABEL</label>
                              <input
                                type="text"
                                value={block.label}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const infoBlocks = [...p.about.infoBlocks];
                                    infoBlocks[idx] = { ...infoBlocks[idx], label: e.target.value };
                                    return { ...p, about: { ...p.about, infoBlocks } };
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-5">
                              <label className={labelClass}>VALUE</label>
                              <input
                                type="text"
                                value={block.value}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const infoBlocks = [...p.about.infoBlocks];
                                    infoBlocks[idx] = { ...infoBlocks[idx], value: e.target.value };
                                    return { ...p, about: { ...p.about, infoBlocks } };
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2 flex items-center gap-2 pb-2">
                              <input
                                id={`accent-${block.id}`}
                                type="checkbox"
                                checked={Boolean(block.accent)}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const infoBlocks = [...p.about.infoBlocks];
                                    infoBlocks[idx] = { ...infoBlocks[idx], accent: e.target.checked };
                                    return { ...p, about: { ...p.about, infoBlocks } };
                                  })
                                }
                                className="accent-[#B8FF00]"
                              />
                              <label htmlFor={`accent-${block.id}`} className="font-mono text-[10px] text-[#FFFFFF]/68">
                                ACCENT
                              </label>
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    about: {
                                      ...p.about,
                                      infoBlocks: p.about.infoBlocks.filter((_, i) => i !== idx),
                                    },
                                  }))
                                }
                                className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Statistics */}
                      <div className="space-y-3 pt-2 border-t border-[#B8FF00]/16">
                        <span className={labelClass}>STATISTICS</span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {draft.about.stats.map((st, idx) => (
                            <div key={st.id} className="space-y-2 border border-[#B8FF00]/16 p-3.5 bg-[#000000]">
                              <div>
                                <label className={labelClass}>VALUE</label>
                                <input
                                  type="text"
                                  value={st.value}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const stats = [...p.about.stats];
                                      stats[idx] = { ...stats[idx], value: e.target.value };
                                      return { ...p, about: { ...p.about, stats } };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>LABEL</label>
                                <input
                                  type="text"
                                  value={st.label}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const stats = [...p.about.stats];
                                      stats[idx] = { ...stats[idx], label: e.target.value };
                                      return { ...p, about: { ...p.about, stats } };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. SKILLS */}
                {activeTab === 'SKILLS' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                        Skills &amp; Creative Arsenal
                      </h2>
                      <button
                        type="button"
                        onClick={handleAddSkill}
                        className="inline-flex items-center gap-1.5 bg-[#B8FF00] text-[#000000] font-mono text-[11px] font-medium tracking-[0.14em] px-3.5 py-2 hover:bg-[#B8FF00]/90 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ADD SKILL</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {draft.skills.map((skill, idx) => (
                        <div
                          key={skill.id}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                        >
                          <div className="md:col-span-4">
                            <label className={labelClass}>SKILL NAME</label>
                            <input
                              type="text"
                              value={skill.name}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const skills = [...p.skills];
                                  skills[idx] = { ...skills[idx], name: e.target.value };
                                  return { ...p, skills };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelClass}>CATEGORY</label>
                            <select
                              value={skill.category}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const skills = [...p.skills];
                                  skills[idx] = {
                                    ...skills[idx],
                                    category: e.target.value as SkillCategory,
                                  };
                                  return { ...p, skills };
                                })
                              }
                              className={inputClass}
                            >
                              <option value="CODE">CODE</option>
                              <option value="DESIGN">DESIGN</option>
                              <option value="MOTION">MOTION</option>
                              <option value="AI">AI</option>
                            </select>
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelClass}>PERCENT (%)</label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={skill.proficiency}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const skills = [...p.skills];
                                  skills[idx] = {
                                    ...skills[idx],
                                    proficiency: Number(e.target.value),
                                  };
                                  return { ...p, skills };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className={labelClass}>DETAIL</label>
                            <input
                              type="text"
                              value={skill.detail}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const skills = [...p.skills];
                                  skills[idx] = { ...skills[idx], detail: e.target.value };
                                  return { ...p, skills };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-2 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  skills: swapItems(p.skills, idx, idx - 1),
                                }))
                              }
                              aria-label="Move skill up"
                              className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draft.skills.length - 1}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  skills: swapItems(p.skills, idx, idx + 1),
                                }))
                              }
                              aria-label="Move skill down"
                              className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  skills: p.skills.filter((_, i) => i !== idx),
                                }))
                              }
                              aria-label={`Delete ${skill.name}`}
                              className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. SERVICES */}
                {activeTab === 'SERVICES' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                        Services &amp; Expertise
                      </h2>
                      <button
                        type="button"
                        onClick={handleAddService}
                        className="inline-flex items-center gap-1.5 bg-[#B8FF00] text-[#000000] font-mono text-[11px] font-medium tracking-[0.14em] px-3.5 py-2 hover:bg-[#B8FF00]/90 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ADD SERVICE</span>
                      </button>
                    </div>

                    <div className="space-y-4">
                      {draft.services.map((srv, idx) => (
                        <div
                          key={srv.id}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-4 space-y-3"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                            <div className="md:col-span-2">
                              <label className={labelClass}>NUMBER</label>
                              <input
                                type="text"
                                value={srv.number}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const services = [...p.services];
                                    services[idx] = { ...services[idx], number: e.target.value };
                                    return { ...p, services };
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="md:col-span-3">
                              <label className={labelClass}>TITLE</label>
                              <input
                                type="text"
                                value={srv.title}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const services = [...p.services];
                                    services[idx] = { ...services[idx], title: e.target.value };
                                    return { ...p, services };
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className={labelClass}>ICON</label>
                              <select
                                value={srv.icon}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const services = [...p.services];
                                    services[idx] = {
                                      ...services[idx],
                                      icon: e.target.value as ServiceIconKey,
                                    };
                                    return { ...p, services };
                                  })
                                }
                                className={inputClass}
                              >
                                <option value="code">CODE</option>
                                <option value="layout">LAYOUT</option>
                                <option value="palette">DESIGN</option>
                                <option value="film">VIDEO</option>
                                <option value="sparkles">MOTION</option>
                                <option value="cpu">AI / CPU</option>
                                <option value="globe">WEB / GLOBE</option>
                                <option value="layers">SYSTEMS</option>
                              </select>
                            </div>
                            <div className="md:col-span-3">
                              <label className={labelClass}>DELIVERABLE</label>
                              <input
                                type="text"
                                value={srv.deliverable}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const services = [...p.services];
                                    services[idx] = {
                                      ...services[idx],
                                      deliverable: e.target.value,
                                    };
                                    return { ...p, services };
                                  })
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="md:col-span-2 flex items-center justify-end gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    services: swapItems(p.services, idx, idx - 1),
                                  }))
                                }
                                className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.services.length - 1}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    services: swapItems(p.services, idx, idx + 1),
                                  }))
                                }
                                className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    services: p.services.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div>
                            <label className={labelClass}>DESCRIPTION</label>
                            <textarea
                              rows={2}
                              value={srv.description}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const services = [...p.services];
                                  services[idx] = { ...services[idx], description: e.target.value };
                                  return { ...p, services };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. PORTFOLIO / WORK */}
                {activeTab === 'PORTFOLIO' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                          Portfolio / Selected Work
                        </h2>
                        <p className="mt-1 text-xs text-[#FFFFFF]/68">
                          Full control over projects, images, videos, URLs, order, and featured status.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddProject}
                        className="inline-flex items-center gap-2 bg-[#B8FF00] text-[#000000] font-mono text-xs font-medium tracking-[0.16em] px-4 py-2.5 hover:bg-[#B8FF00]/90 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>ADD PROJECT</span>
                      </button>
                    </div>

                    <div className="space-y-6">
                      {draft.projects.map((prj, idx) => (
                        <div
                          key={prj.id}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-5 space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B8FF00]/16 pb-3">
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs text-[#FFFFFF] tabular-nums">
                                {prj.number} — {prj.title}
                              </span>
                              {prj.featured && (
                                <span className="font-mono text-[10px] tracking-[0.14em] text-[#FFFFFF] border border-[#B8FF00]/32 px-2 py-0.5">
                                  FEATURED
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    projects: swapItems(p.projects, idx, idx - 1),
                                  }))
                                }
                                className="p-1.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                                title="Move up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.projects.length - 1}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    projects: swapItems(p.projects, idx, idx + 1),
                                  }))
                                }
                                className="p-1.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                                title="Move down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>

                              {confirmDeleteId === prj.id ? (
                                <div className="flex items-center gap-1 border border-[#B8FF00]/45 px-2 py-1 bg-[#B8FF00]/[0.08]">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDraft((p) => ({
                                        ...p,
                                        projects: p.projects.filter((_, i) => i !== idx),
                                      }));
                                      setConfirmDeleteId(null);
                                    }}
                                    className="font-mono text-[10px] text-[#FFFFFF] hover:underline px-1.5 cursor-pointer"
                                  >
                                    CONFIRM DELETE
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="font-mono text-[10px] text-[#FFFFFF]/68 hover:text-[#B8FF00] px-1.5 cursor-pointer"
                                  >
                                    CANCEL
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(prj.id)}
                                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FFFFFF]/68 hover:text-[#B8FF00] px-2 py-1 border border-[#B8FF00]/16 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>DELETE</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            <div className="lg:col-span-4 space-y-3">
                              <div className="aspect-[16/10] bg-[#000000] border border-[#B8FF00]/16 overflow-hidden">
                                {prj.videoUrl ? (
                                  <video
                                    src={prj.videoUrl}
                                    poster={prj.imageUrl}
                                    muted
                                    loop
                                    autoPlay
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <SafeImage
                                    src={prj.imageUrl}
                                    alt={prj.title}
                                    className="w-full h-full object-cover"
                                    fallbackLabel={prj.title}
                                    fallbackIndex={prj.number}
                                  />
                                )}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <label className="inline-flex items-center gap-1.5 border border-[#B8FF00]/22 px-2.5 py-1.5 font-mono text-[10px] text-[#FFFFFF] hover:border-[#B8FF00]/50 cursor-pointer">
                                  <Upload className="w-3 h-3" />
                                  <span>
                                    {uploadingTarget === `img-${prj.id}`
                                      ? 'UPLOADING...'
                                      : 'UPLOAD IMAGE'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        uploadMediaFile(file, `img-${prj.id}`, (asset) => {
                                          setDraft((p) => {
                                            const projects = [...p.projects];
                                            projects[idx] = { ...projects[idx], imageUrl: asset.url };
                                            return { ...p, projects };
                                          });
                                        });
                                      }
                                    }}
                                  />
                                </label>

                                <label className="inline-flex items-center gap-1.5 border border-[#B8FF00]/22 px-2.5 py-1.5 font-mono text-[10px] text-[#FFFFFF] hover:border-[#B8FF00]/50 cursor-pointer">
                                  <Film className="w-3 h-3" />
                                  <span>
                                    {uploadingTarget === `vid-${prj.id}`
                                      ? 'UPLOADING...'
                                      : 'UPLOAD VIDEO'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="video/mp4,video/webm"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        uploadMediaFile(file, `vid-${prj.id}`, (asset) => {
                                          setDraft((p) => {
                                            const projects = [...p.projects];
                                            projects[idx] = { ...projects[idx], videoUrl: asset.url };
                                            return { ...p, projects };
                                          });
                                        });
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>

                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-12 gap-3">
                              <div className="sm:col-span-2">
                                <label className={labelClass}>NO.</label>
                                <input
                                  type="text"
                                  value={prj.number}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = { ...projects[idx], number: e.target.value };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div className="sm:col-span-6">
                                <label className={labelClass}>PROJECT TITLE</label>
                                <input
                                  type="text"
                                  value={prj.title}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = { ...projects[idx], title: e.target.value };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className={labelClass}>YEAR</label>
                                <input
                                  type="text"
                                  value={prj.year}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = { ...projects[idx], year: e.target.value };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className={labelClass}>LAYOUT</label>
                                <select
                                  value={prj.layout}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = {
                                        ...projects[idx],
                                        layout: e.target.value as ProjectLayoutType,
                                      };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                >
                                  <option value="large">LARGE</option>
                                  <option value="small">SMALL</option>
                                  <option value="horizontal">HORIZONTAL</option>
                                </select>
                              </div>

                              <div className="sm:col-span-5">
                                <label className={labelClass}>CATEGORY</label>
                                <input
                                  type="text"
                                  value={prj.category}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = {
                                        ...projects[idx],
                                        category: e.target.value,
                                      };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <label className={labelClass}>STACK</label>
                                <input
                                  type="text"
                                  value={prj.stack}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = { ...projects[idx], stack: e.target.value };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div className="sm:col-span-3 flex items-end pb-2.5">
                                <label className="inline-flex items-center gap-2 font-mono text-xs text-[#FFFFFF]/85 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={prj.featured}
                                    onChange={(e) =>
                                      setDraft((p) => {
                                        const projects = [...p.projects];
                                        projects[idx] = {
                                          ...projects[idx],
                                          featured: e.target.checked,
                                        };
                                        return { ...p, projects };
                                      })
                                    }
                                    className="accent-[#B8FF00]"
                                  />
                                  <span>FEATURED</span>
                                </label>
                              </div>

                              <div className="sm:col-span-6">
                                <label className={labelClass}>IMAGE URL</label>
                                <input
                                  type="text"
                                  value={prj.imageUrl}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = {
                                        ...projects[idx],
                                        imageUrl: e.target.value,
                                      };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>

                              <div className="sm:col-span-6">
                                <label className={labelClass}>VIDEO URL (OPTIONAL MP4/WEBM)</label>
                                <input
                                  type="text"
                                  value={prj.videoUrl}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = {
                                        ...projects[idx],
                                        videoUrl: e.target.value,
                                      };
                                      return { ...p, projects };
                                    })
                                  }
                                  placeholder="Optional video URL"
                                  className={inputClass}
                                />
                              </div>

                              <div className="sm:col-span-9">
                                <label className={labelClass}>PROJECT URL</label>
                                <input
                                  type="url"
                                  value={prj.projectUrl}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = {
                                        ...projects[idx],
                                        projectUrl: e.target.value,
                                      };
                                      return { ...p, projects };
                                    })
                                  }
                                  placeholder="https://..."
                                  className={inputClass}
                                />
                              </div>
                              <div className="sm:col-span-3 flex items-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = { ...projects[idx], projectUrl: '' };
                                      return { ...p, projects };
                                    })
                                  }
                                  className="w-full py-2.5 border border-[#B8FF00]/22 font-mono text-[10px] text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                                >
                                  CLEAR URL
                                </button>
                              </div>

                              <div className="sm:col-span-12">
                                <label className={labelClass}>DESCRIPTION</label>
                                <textarea
                                  rows={2}
                                  value={prj.description}
                                  onChange={(e) =>
                                    setDraft((p) => {
                                      const projects = [...p.projects];
                                      projects[idx] = {
                                        ...projects[idx],
                                        description: e.target.value,
                                      };
                                      return { ...p, projects };
                                    })
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. CONTACT */}
                {activeTab === 'CONTACT' && (
                  <div className="space-y-5">
                    <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">Contact Controls</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>HEADLINE LINES (ONE PER LINE)</label>
                        <textarea
                          rows={4}
                          value={draft.contact.headlineLines.join('\n')}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              contact: {
                                ...p.contact,
                                headlineLines: e.target.value.split('\n'),
                              },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className={labelClass}>PRIMARY EMAIL</label>
                          <input
                            type="email"
                            value={draft.contact.email}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                contact: { ...p.contact, email: e.target.value },
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>LOCATION</label>
                          <input
                            type="text"
                            value={draft.contact.location}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                contact: { ...p.contact, location: e.target.value },
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>CONTACT CTA TEXT</label>
                        <input
                          type="text"
                          value={draft.contact.ctaLabel}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              contact: { ...p.contact, ctaLabel: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>CONTACT CTA URL</label>
                        <input
                          type="text"
                          value={draft.contact.ctaUrl}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              contact: { ...p.contact, ctaUrl: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelClass}>CONTACT TEXT / SUBCOPY</label>
                        <input
                          type="text"
                          value={draft.contact.subcopy}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              contact: { ...p.contact, subcopy: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#B8FF00]/16">
                      <div className="flex items-center justify-between">
                        <span className={labelClass}>SOCIAL &amp; EXTERNAL LINKS</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              contact: {
                                ...p.contact,
                                socials: [
                                  ...p.contact.socials,
                                  {
                                    id: `soc-${Date.now()}`,
                                    label: 'WEBSITE',
                                    handle: 'muhammedsahalk.dev',
                                    url: 'https://muhammedsahalk.dev',
                                  },
                                ],
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 bg-[#B8FF00] text-[#000000] font-mono text-[11px] px-3 py-1.5 hover:bg-[#B8FF00]/90 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>ADD LINK</span>
                        </button>
                      </div>
                      {draft.contact.socials.map((soc, idx) => (
                        <div
                          key={soc.id}
                          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border border-[#B8FF00]/16 p-3.5 bg-[#000000]"
                        >
                          <div className="md:col-span-3">
                            <label className={labelClass}>PLATFORM</label>
                            <input
                              type="text"
                              value={soc.label}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const socials = [...p.contact.socials];
                                  socials[idx] = { ...socials[idx], label: e.target.value };
                                  return { ...p, contact: { ...p.contact, socials } };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-4">
                            <label className={labelClass}>HANDLE</label>
                            <input
                              type="text"
                              value={soc.handle}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const socials = [...p.contact.socials];
                                  socials[idx] = { ...socials[idx], handle: e.target.value };
                                  return { ...p, contact: { ...p.contact, socials } };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-4">
                            <label className={labelClass}>URL</label>
                            <input
                              type="text"
                              value={soc.url}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const socials = [...p.contact.socials];
                                  socials[idx] = { ...socials[idx], url: e.target.value };
                                  return { ...p, contact: { ...p.contact, socials } };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  contact: {
                                    ...p.contact,
                                    socials: p.contact.socials.filter((_, i) => i !== idx),
                                  },
                                }))
                              }
                              className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 7. MEDIA LIBRARY */}
                {activeTab === 'MEDIA' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                          Images &amp; Media Manager
                        </h2>
                        <p className="mt-1 text-xs text-[#FFFFFF]/68">
                          Upload images or videos (JPG, PNG, WEBP, GIF, MP4, WEBM) and assign them anywhere.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => mediaUploadInputRef.current?.click()}
                        className="inline-flex items-center gap-2 bg-[#B8FF00] text-[#000000] font-mono text-xs font-medium tracking-[0.16em] px-4 py-2.5 hover:bg-[#B8FF00]/90 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingTarget === 'library' ? 'UPLOADING...' : 'UPLOAD MEDIA'}
                        </span>
                      </button>
                      <input
                        ref={mediaUploadInputRef}
                        type="file"
                        accept="image/*,video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            uploadMediaFile(file, 'library');
                            e.target.value = '';
                          }
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {draft.mediaLibrary.map((asset) => (
                        <div
                          key={asset.id}
                          className="border border-[#B8FF00]/16 bg-[#000000] flex flex-col overflow-hidden"
                        >
                          <div className="aspect-[16/10] bg-[#000000] relative overflow-hidden">
                            {asset.type === 'video' ? (
                              <video
                                src={asset.url}
                                controls
                                muted
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <SafeImage
                                src={asset.url}
                                alt={asset.name}
                                className="w-full h-full object-cover"
                                fallbackLabel={asset.name}
                              />
                            )}
                            <span className="absolute top-2 left-2 bg-[#000000]/88 border border-[#B8FF00]/45 px-2 py-0.5 font-mono text-[10px] text-[#FFFFFF] rounded">
                              {asset.type.toUpperCase()}
                            </span>
                          </div>

                          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                            <div>
                              <p className="text-sm font-medium text-[#FFFFFF] truncate">{asset.name}</p>
                              <p className="mt-1 font-mono text-[10px] text-[#FFFFFF]/52 truncate">
                                {asset.url}
                              </p>
                            </div>

                            <div className="space-y-2 pt-2 border-t border-[#B8FF00]/16">
                              {asset.type === 'image' && (
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDraft((p) => ({
                                        ...p,
                                        hero: { ...p.hero, portraitUrl: asset.url },
                                      }))
                                    }
                                    className="font-mono text-[10px] px-2 py-1 border border-[#B8FF00]/22 text-[#FFFFFF]/85 hover:border-[#B8FF00]/50 hover:text-[#B8FF00] cursor-pointer"
                                  >
                                    SET HERO
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDraft((p) => ({
                                        ...p,
                                        about: { ...p.about, imageUrl: asset.url },
                                      }))
                                    }
                                    className="font-mono text-[10px] px-2 py-1 border border-[#B8FF00]/22 text-[#FFFFFF]/85 hover:border-[#B8FF00]/50 hover:text-[#B8FF00] cursor-pointer"
                                  >
                                    SET ABOUT
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDraft((p) => ({
                                        ...p,
                                        settings: { ...p.settings, socialPreviewImage: asset.url },
                                      }))
                                    }
                                    className="font-mono text-[10px] px-2 py-1 border border-[#B8FF00]/22 text-[#FFFFFF]/85 hover:border-[#B8FF00]/50 hover:text-[#B8FF00] cursor-pointer"
                                  >
                                    SET SEO
                                  </button>
                                </div>
                              )}

                              <div className="flex items-center gap-2">
                                <select
                                  defaultValue=""
                                  onChange={(e) => {
                                    const projectId = e.target.value;
                                    if (!projectId) return;
                                    setDraft((p) => ({
                                      ...p,
                                      projects: p.projects.map((proj) =>
                                        proj.id === projectId
                                          ? asset.type === 'video'
                                            ? { ...proj, videoUrl: asset.url }
                                            : { ...proj, imageUrl: asset.url }
                                          : proj
                                      ),
                                    }));
                                    e.target.value = '';
                                  }}
                                  className="flex-1 bg-[#000000] border border-[#B8FF00]/22 px-2 py-1.5 font-mono text-[10px] text-[#FFFFFF]/85"
                                >
                                  <option value="">ASSIGN TO PROJECT...</option>
                                  {draft.projects.map((proj) => (
                                    <option key={proj.id} value={proj.id}>
                                      {proj.number} · {proj.title}
                                    </option>
                                  ))}
                                </select>

                                {confirmDeleteId === asset.id ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMediaAsset(asset)}
                                    className="px-2 py-1.5 bg-[#B8FF00] text-[#000000] font-mono text-[10px] cursor-pointer"
                                  >
                                    CONFIRM
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(asset.id)}
                                    aria-label={`Delete ${asset.name}`}
                                    className="p-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 8. LINKS / URL MANAGEMENT */}
                {activeTab === 'LINKS' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                        Links &amp; URL Management
                      </h2>
                      <p className="mt-1 text-xs text-[#FFFFFF]/68">
                        Centralized control for CTA buttons, portfolio project URLs, social media, and external links.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-[#B8FF00]/16 bg-[#000000] p-5">
                      <div>
                        <label className={labelClass}>HERO CTA BUTTON URL</label>
                        <input
                          type="text"
                          value={draft.hero.ctaUrl}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, ctaUrl: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>CONTACT CTA BUTTON URL</label>
                        <input
                          type="text"
                          value={draft.contact.ctaUrl}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              contact: { ...p.contact, ctaUrl: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="border border-[#B8FF00]/16 bg-[#000000] p-5 space-y-4">
                      <span className={labelClass}>PORTFOLIO PROJECT URLS</span>
                      {draft.projects.map((prj, idx) => (
                        <div key={prj.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          <span className="sm:col-span-4 font-mono text-xs text-[#FFFFFF] truncate">
                            {prj.number} · {prj.title}
                          </span>
                          <input
                            type="url"
                            value={prj.projectUrl}
                            onChange={(e) =>
                              setDraft((p) => {
                                const projects = [...p.projects];
                                projects[idx] = { ...projects[idx], projectUrl: e.target.value };
                                return { ...p, projects };
                              })
                            }
                            placeholder="https://..."
                            className={`sm:col-span-6 ${inputClass}`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => {
                                const projects = [...p.projects];
                                projects[idx] = { ...projects[idx], projectUrl: '' };
                                return { ...p, projects };
                              })
                            }
                            className="sm:col-span-2 py-2.5 border border-[#B8FF00]/22 font-mono text-[10px] text-[#FFFFFF]/68 hover:text-[#B8FF00] cursor-pointer"
                          >
                            REMOVE
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="border border-[#B8FF00]/16 bg-[#000000] p-5 space-y-4">
                      <span className={labelClass}>SOCIAL &amp; EXTERNAL WEBSITE LINKS</span>
                      {draft.contact.socials.map((soc, idx) => (
                        <div key={soc.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          <span className="sm:col-span-3 font-mono text-xs text-[#FFFFFF]">
                            {soc.label}
                          </span>
                          <input
                            type="text"
                            value={soc.handle}
                            onChange={(e) =>
                              setDraft((p) => {
                                const socials = [...p.contact.socials];
                                socials[idx] = { ...socials[idx], handle: e.target.value };
                                return { ...p, contact: { ...p.contact, socials } };
                              })
                            }
                            className={`sm:col-span-4 ${inputClass}`}
                          />
                          <input
                            type="text"
                            value={soc.url}
                            onChange={(e) =>
                              setDraft((p) => {
                                const socials = [...p.contact.socials];
                                socials[idx] = { ...socials[idx], url: e.target.value };
                                return { ...p, contact: { ...p.contact, socials } };
                              })
                            }
                            className={`sm:col-span-5 ${inputClass}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 9. NAVIGATION */}
                {activeTab === 'NAVIGATION' && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                        Navigation &amp; Section Order
                      </h2>
                      <p className="mt-1 text-xs text-[#FFFFFF]/68">
                        Rename menu labels, reorder sections on the live page, or toggle sections on/off.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {draft.navigation.map((nav, idx) => (
                        <div
                          key={nav.id}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 font-mono text-xs text-[#FFFFFF]/52">
                            SECTION: <span className="text-[#FFFFFF] uppercase">{nav.id}</span>
                          </div>
                          <div className="sm:col-span-5">
                            <input
                              type="text"
                              value={nav.label}
                              onChange={(e) =>
                                setDraft((p) => {
                                  const navigation = [...p.navigation];
                                  navigation[idx] = { ...navigation[idx], label: e.target.value };
                                  return { ...p, navigation };
                                })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="inline-flex items-center gap-2 font-mono text-xs text-[#FFFFFF]/85 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={nav.enabled}
                                onChange={(e) =>
                                  setDraft((p) => {
                                    const navigation = [...p.navigation];
                                    navigation[idx] = {
                                      ...navigation[idx],
                                      enabled: e.target.checked,
                                    };
                                    return { ...p, navigation };
                                  })
                                }
                                className="accent-[#B8FF00]"
                              />
                              <span>{nav.enabled ? 'ENABLED' : 'HIDDEN'}</span>
                            </label>
                          </div>
                          <div className="sm:col-span-2 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  navigation: swapItems(p.navigation, idx, idx - 1),
                                }))
                              }
                              className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draft.navigation.length - 1}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  navigation: swapItems(p.navigation, idx, idx + 1),
                                }))
                              }
                              className="p-2.5 border border-[#B8FF00]/16 text-[#FFFFFF]/68 hover:text-[#B8FF00] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 10. COLORS & THEME */}
                {activeTab === 'THEME' && (
                  <div className="space-y-6">
                    <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">Colors &amp; Theme</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: 'accentColor' as const, label: 'ACCENT COLOR' },
                        { key: 'backgroundColor' as const, label: 'BACKGROUND COLOR' },
                        { key: 'surfaceColor' as const, label: 'SURFACE COLOR' },
                        { key: 'textColor' as const, label: 'TEXT COLOR' },
                      ].map((field) => (
                        <div
                          key={field.key}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-4 flex items-center justify-between gap-4"
                        >
                          <div className="flex-1">
                            <label className={labelClass}>{field.label}</label>
                            <input
                              type="text"
                              value={draft.theme[field.key]}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  theme: { ...p.theme, [field.key]: e.target.value },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                          <input
                            type="color"
                            value={draft.theme[field.key]}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                theme: { ...p.theme, [field.key]: e.target.value.toUpperCase() },
                              }))
                            }
                            className="w-12 h-12 bg-transparent border border-[#B8FF00]/22 cursor-pointer shrink-0"
                          />
                        </div>
                      ))}

                      <div className="border border-[#B8FF00]/16 bg-[#000000] p-4">
                        <label className={labelClass}>AMBIENT GRADIENT STYLE</label>
                        <select
                          value={draft.theme.gradientStyle}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              theme: {
                                ...p.theme,
                                gradientStyle: e.target.value as GradientStyle,
                              },
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="subtle-accent">SUBTLE LIME MESH</option>
                          <option value="obsidian-radial">LIME RADIAL</option>
                          <option value="none">NONE (FLAT)</option>
                        </select>
                      </div>

                      <div className="border border-[#B8FF00]/16 bg-[#000000] p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className={labelClass}>GLOW INTENSITY</label>
                          <span className="font-mono text-xs text-[#FFFFFF] tabular-nums">
                            {draft.theme.glowIntensity}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.theme.glowIntensity}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              theme: { ...p.theme, glowIntensity: Number(e.target.value) },
                            }))
                          }
                          className="w-full accent-[#B8FF00]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 11. ANIMATIONS */}
                {activeTab === 'ANIMATIONS' && (
                  <div className="space-y-6">
                    <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                      Animation Controls
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        {
                          key: 'introEnabled' as const,
                          title: 'INTRO ANIMATION',
                          desc: 'Play the opening SAHAL sequence on entry.',
                        },
                        {
                          key: 'sectionAnimations' as const,
                          title: 'SECTION ENTRANCES',
                          desc: 'Reveal headings, cards, and rows smoothly as sections enter view.',
                        },
                        {
                          key: 'scrollAnimations' as const,
                          title: 'SCROLL TYPOGRAPHY',
                          desc: 'Animate oversized DESIGN × DEVELOPMENT transition banners on scroll.',
                        },
                        {
                          key: 'hoverEffects' as const,
                          title: 'HOVER TRANSFORMATIONS',
                          desc: 'Enable project zoom, skill row shifts, and ambient glow interactions.',
                        },
                      ].map((toggle) => (
                        <label
                          key={toggle.key}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-5 flex items-start justify-between gap-4 cursor-pointer hover:border-[#B8FF00]/40"
                        >
                          <div>
                            <span className="block font-mono text-xs tracking-[0.14em] text-[#FFFFFF]">
                              {toggle.title}
                            </span>
                            <span className="mt-1 block text-xs text-[#FFFFFF]/68">{toggle.desc}</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={draft.animations[toggle.key]}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                animations: { ...p.animations, [toggle.key]: e.target.checked },
                              }))
                            }
                            className="mt-1 accent-[#B8FF00] w-4 h-4 shrink-0"
                          />
                        </label>
                      ))}

                      <div className="md:col-span-2 border border-[#B8FF00]/16 bg-[#000000] p-5">
                        <label className={labelClass}>ANIMATION INTENSITY</label>
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {(['subtle', 'standard', 'dynamic'] as AnimationIntensity[]).map(
                            (level) => (
                              <button
                                key={level}
                                type="button"
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    animations: { ...p.animations, intensity: level },
                                  }))
                                }
                                className={`py-2.5 font-mono text-xs tracking-[0.16em] uppercase border transition-colors cursor-pointer ${
                                  draft.animations.intensity === level
                                    ? 'bg-[#B8FF00] text-[#000000] border-[#B8FF00]/50 font-medium'
                                    : 'border-[#B8FF00]/22 text-[#FFFFFF]/68 hover:text-[#B8FF00]'
                                }`}
                              >
                                {level}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 12. WEBSITE SETTINGS */}
                {activeTab === 'SETTINGS' && (
                  <div className="space-y-5">
                    <h2 className="font-display text-2xl font-bold text-[#FFFFFF]">
                      Website &amp; SEO Settings
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>WEBSITE TITLE</label>
                        <input
                          type="text"
                          value={draft.settings.websiteTitle}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              settings: { ...p.settings, websiteTitle: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>FAVICON URL</label>
                        <input
                          type="text"
                          value={draft.settings.faviconUrl}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              settings: { ...p.settings, faviconUrl: e.target.value },
                            }))
                          }
                          placeholder="/uploads/... or https://..."
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>SEO TITLE (OG:TITLE)</label>
                        <input
                          type="text"
                          value={draft.settings.seoTitle}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              settings: { ...p.settings, seoTitle: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>SOCIAL PREVIEW IMAGE URL (OG:IMAGE)</label>
                        <input
                          type="text"
                          value={draft.settings.socialPreviewImage}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              settings: { ...p.settings, socialPreviewImage: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelClass}>SEO DESCRIPTION</label>
                        <textarea
                          rows={3}
                          value={draft.settings.seoDescription}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              settings: { ...p.settings, seoDescription: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelClass}>FOOTER TEXT</label>
                        <input
                          type="text"
                          value={draft.settings.footerText}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              settings: { ...p.settings, footerText: e.target.value },
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {/* Admin Password & Security */}
                    <div className="pt-6 border-t border-[#B8FF00]/16 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <KeyRound className="w-4 h-4 text-[#FFFFFF]" />
                          <div>
                            <h3 className="font-display text-lg font-bold text-[#FFFFFF]">
                              Admin Password &amp; Security
                            </h3>
                            <p className="text-xs text-[#FFFFFF]/68">
                              Update the password used to unlock this admin dashboard.
                            </p>
                          </div>
                        </div>

                        {!envManaged && (
                          <button
                            type="button"
                            onClick={() => setShowPasswords((v) => !v)}
                            className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] px-3 py-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/85 hover:border-[#B8FF00]/50 hover:text-[#B8FF00] transition-colors cursor-pointer"
                          >
                            {showPasswords ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                            <span>{showPasswords ? 'HIDE' : 'SHOW'}</span>
                          </button>
                        )}
                      </div>

                      {envManaged ? (
                        <div className="border border-[#B8FF00]/22 bg-[#000000] p-4 text-xs text-[#FFFFFF]/85 leading-relaxed">
                          Your admin password is currently controlled by the{' '}
                          <span className="font-mono text-[#FFFFFF]">ADMIN_PASSWORD</span>{' '}
                          environment secret. To change it, update that secret in your project
                          Settings &rarr; Secrets and restart the server.
                        </div>
                      ) : (
                        <form
                          onSubmit={handleChangePassword}
                          className="border border-[#B8FF00]/16 bg-[#000000] p-5 space-y-4"
                        >
                          {pwError && (
                            <div
                              role="alert"
                              className="border border-[#B8FF00]/45 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-xs text-[#FFFFFF]"
                            >
                              {pwError}
                            </div>
                          )}
                          {pwSuccess && (
                            <div
                              role="status"
                              className="border border-[#B8FF00]/32 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-xs text-[#FFFFFF] flex items-center gap-2"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>{pwSuccess}</span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label htmlFor="admin-current-pw" className={labelClass}>
                                CURRENT PASSWORD
                              </label>
                              <input
                                id="admin-current-pw"
                                type={showPasswords ? 'text' : 'password'}
                                autoComplete="current-password"
                                value={currentPassword}
                                onChange={(e) => {
                                  setCurrentPassword(e.target.value);
                                  setPwError(null);
                                  setPwSuccess(null);
                                }}
                                placeholder="Enter current password"
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label htmlFor="admin-new-pw" className={labelClass}>
                                NEW PASSWORD
                              </label>
                              <input
                                id="admin-new-pw"
                                type={showPasswords ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={(e) => {
                                  setNewPassword(e.target.value);
                                  setPwError(null);
                                  setPwSuccess(null);
                                }}
                                placeholder="Minimum 4 characters"
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label htmlFor="admin-confirm-pw" className={labelClass}>
                                CONFIRM NEW PASSWORD
                              </label>
                              <input
                                id="admin-confirm-pw"
                                type={showPasswords ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={confirmNewPassword}
                                onChange={(e) => {
                                  setConfirmNewPassword(e.target.value);
                                  setPwError(null);
                                  setPwSuccess(null);
                                }}
                                placeholder="Re-enter new password"
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <span className="font-mono text-[10px] tracking-[0.12em] text-[#FFFFFF]/52">
                              Changing password automatically invalidates older admin sessions.
                            </span>
                            <button
                              type="submit"
                              disabled={pwLoading}
                              className="inline-flex items-center gap-2 bg-[#B8FF00] text-[#000000] font-mono text-[11px] font-medium tracking-[0.16em] px-4 py-2.5 hover:bg-[#B8FF00]/90 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>{pwLoading ? 'UPDATING...' : 'UPDATE PASSWORD'}</span>
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* Backend Storage Status & User Accounts Management */}
                    <div className="pt-6 border-t border-[#B8FF00]/16 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#B8FF00]/18 bg-[#000000] px-4 py-3">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-[#FFFFFF]/65 uppercase">
                          DATABASE STORAGE
                        </span>
                        <span
                          className={`font-mono text-xs ${
                            storagePersistent ? 'text-[#B8FF00]' : 'text-[#FFFFFF]'
                          }`}
                        >
                          {storageLabel || 'Connected Backend API'}
                        </span>
                      </div>

                      {currentUser?.role === 'admin' && (
                        <div className="space-y-4 pt-2">
                          <div className="flex items-center gap-2.5">
                            <User className="w-4 h-4 text-[#B8FF00]" />
                            <div>
                              <h3 className="font-display text-lg font-bold text-[#FFFFFF]">
                                User Accounts
                              </h3>
                              <p className="text-xs text-[#FFFFFF]/68">
                                Create login accounts so team members can sign in and edit content.
                              </p>
                            </div>
                          </div>

                          {usersError && (
                            <div
                              role="alert"
                              className="border border-[#B8FF00]/45 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-xs text-[#FFFFFF]"
                            >
                              {usersError}
                            </div>
                          )}
                          {usersSuccess && (
                            <div
                              role="status"
                              className="border border-[#B8FF00]/32 bg-[#B8FF00]/[0.08] px-3.5 py-2.5 text-xs text-[#FFFFFF] flex items-center gap-2"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0 text-[#B8FF00]" />
                              <span>{usersSuccess}</span>
                            </div>
                          )}

                          <form
                            onSubmit={handleCreateUser}
                            className="border border-[#B8FF00]/16 bg-[#000000] p-5 space-y-4"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                              <div>
                                <label htmlFor="new-user-username" className={labelClass}>
                                  USERNAME OR EMAIL
                                </label>
                                <input
                                  id="new-user-username"
                                  type="text"
                                  required
                                  value={newUserName}
                                  onChange={(e) => setNewUserName(e.target.value)}
                                  placeholder="e.g. editor1 or name@domain.com"
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="new-user-display" className={labelClass}>
                                  DISPLAY NAME
                                </label>
                                <input
                                  id="new-user-display"
                                  type="text"
                                  value={newUserDisplayName}
                                  onChange={(e) => setNewUserDisplayName(e.target.value)}
                                  placeholder="Full name"
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="new-user-password" className={labelClass}>
                                  PASSWORD
                                </label>
                                <input
                                  id="new-user-password"
                                  type={showPasswords ? 'text' : 'password'}
                                  required
                                  value={newUserPassword}
                                  onChange={(e) => setNewUserPassword(e.target.value)}
                                  placeholder="Min 4 chars"
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="new-user-role" className={labelClass}>
                                  ROLE
                                </label>
                                <select
                                  id="new-user-role"
                                  value={newUserRole}
                                  onChange={(e) =>
                                    setNewUserRole(
                                      e.target.value === 'admin' ? 'admin' : 'editor'
                                    )
                                  }
                                  className={inputClass}
                                >
                                  <option value="editor">Editor</option>
                                  <option value="admin">Admin</option>
                                </select>
                              </div>
                            </div>
                            <div className="flex justify-end">
                              <button
                                type="submit"
                                disabled={usersLoading}
                                className="inline-flex items-center gap-2 bg-[#B8FF00] text-[#000000] font-mono text-[11px] font-medium tracking-[0.16em] px-4 py-2.5 hover:bg-[#B8FF00]/90 transition-colors disabled:opacity-60 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>{usersLoading ? 'CREATING...' : 'CREATE USER'}</span>
                              </button>
                            </div>
                          </form>

                          <div className="border border-[#B8FF00]/16 divide-y divide-[#B8FF00]/14">
                            {managedUsers.length === 0 ? (
                              <p className="p-4 text-xs text-[#FFFFFF]/60 font-mono">
                                {usersLoading
                                  ? 'Loading user accounts...'
                                  : 'No additional user accounts created yet.'}
                              </p>
                            ) : (
                              managedUsers.map((u) => (
                                <div
                                  key={u.id}
                                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#000000]"
                                >
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs text-[#FFFFFF] font-medium">
                                        {u.username}
                                      </span>
                                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#B8FF00] border border-[#B8FF00]/30 px-1.5 py-0.5">
                                        {u.role}
                                      </span>
                                      {!u.active && (
                                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#FFFFFF]/55 border border-[#FFFFFF]/25 px-1.5 py-0.5">
                                          Disabled
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-[#FFFFFF]/60">{u.displayName}</p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    {resetPwUserId === u.id ? (
                                      <>
                                        <input
                                          type="password"
                                          value={resetPwValue}
                                          onChange={(e) => setResetPwValue(e.target.value)}
                                          placeholder="New password"
                                          className="bg-[#000000] border border-[#B8FF00]/35 px-2.5 py-1.5 text-xs text-[#FFFFFF] w-32"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdateUser(u.id, { password: resetPwValue })
                                          }
                                          className="font-mono text-[10px] px-2.5 py-1.5 bg-[#B8FF00] text-[#000000] cursor-pointer"
                                        >
                                          SET
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setResetPwUserId(null);
                                            setResetPwValue('');
                                          }}
                                          className="font-mono text-[10px] px-2 py-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/70 cursor-pointer"
                                        >
                                          CANCEL
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdateUser(u.id, {
                                              role: u.role === 'admin' ? 'editor' : 'admin',
                                            })
                                          }
                                          className="font-mono text-[10px] tracking-[0.1em] px-2.5 py-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/80 hover:border-[#B8FF00] hover:text-[#B8FF00] cursor-pointer"
                                        >
                                          {u.role === 'admin' ? 'MAKE EDITOR' : 'MAKE ADMIN'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdateUser(u.id, { active: !u.active })
                                          }
                                          className="font-mono text-[10px] tracking-[0.1em] px-2.5 py-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/80 hover:border-[#B8FF00] hover:text-[#B8FF00] cursor-pointer"
                                        >
                                          {u.active ? 'DISABLE' : 'ENABLE'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setResetPwUserId(u.id);
                                            setResetPwValue('');
                                          }}
                                          className="font-mono text-[10px] tracking-[0.1em] px-2.5 py-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/80 hover:border-[#B8FF00] hover:text-[#B8FF00] cursor-pointer"
                                        >
                                          RESET PW
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => void handleDeleteUser(u)}
                                          className="p-1.5 border border-[#B8FF00]/22 text-[#FFFFFF]/70 hover:border-[#B8FF00] hover:text-[#B8FF00] cursor-pointer"
                                          title={`Delete ${u.username}`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
