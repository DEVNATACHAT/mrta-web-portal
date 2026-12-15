import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { Me, Role } from '../shared/types/api';
import { DEMO_PERSONAS } from '../mocks/mockStore';
import { cfg } from '../shared/config';
import { setActiveDemoRole } from '../shared/api/client';
import { mrtaApi } from '../shared/api/registry';

interface AuthContextValue {
  isAuthenticated: boolean;
  me: Me;
  activePersona: Role;
  backendConnected: boolean;
  loginAs: (role?: Role) => void;
  switchPersona: (role: Role) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [activePersona, setActivePersona] = useState<Role>('admin');
  const [liveMe, setLiveMe] = useState<Me | null>(null);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  useEffect(() => {
    setActiveDemoRole(activePersona);
    if (cfg.apiMode !== 'http' || !isAuthenticated) {
      setLiveMe(null);
      setBackendConnected(false);
      return;
    }

    let cancelled = false;
    mrtaApi
      .me({ demoRole: activePersona })
      .then((raw: Record<string, unknown>) => {
        if (cancelled) return;
        const base = DEMO_PERSONAS[activePersona];
        // For executive persona, keep executive identity/roles while confirming live backend connection
        if (activePersona === 'executive') {
          setLiveMe(base);
          setBackendConnected(true);
          return;
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const r: any = raw;
        const name = r.user?.display_name || r.user?.username || base.name;
        const roles = (Array.isArray(r.roles) && r.roles.length > 0 ? r.roles : base.roles) as Role[];
        const dept = r.department || base.departmentCode;
        setLiveMe({
          ...base,
          id: r.user?.id || base.id,
          username: r.user?.username || base.username,
          name,
          email: r.user?.email || base.email,
          departmentCode: dept,
          roles,
          permissions: {
            ai_enabled: Boolean(r.permissions?.ai_enabled ?? base.permissions.ai_enabled),
            can_review_requests: Boolean(r.permissions?.can_review_requests ?? base.permissions.can_review_requests),
            can_manage_admin: Boolean(r.permissions?.is_admin ?? base.permissions.can_manage_admin),
            can_download: !roles.includes('viewer') || roles.length > 1,
          },
        });
        setBackendConnected(true);
      })
      .catch(() => {
        if (!cancelled) {
          setLiveMe(null);
          setBackendConnected(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activePersona, isAuthenticated]);

  const loginAs = useCallback((role: Role = 'admin') => {
    setActiveDemoRole(role);
    setActivePersona(role);
    setIsAuthenticated(true);
  }, []);

  const switchPersona = useCallback((role: Role) => {
    setActiveDemoRole(role);
    setActivePersona(role);
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        me: liveMe ?? DEMO_PERSONAS[activePersona],
        activePersona,
        backendConnected,
        loginAs,
        switchPersona,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
