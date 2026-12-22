import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ExternalLink,
  ArrowRight,
  AlertCircle,
  Headset,
  Loader2,
  FlaskConical,
  User,
  Lock,
} from 'lucide-react';
import { api } from '../services/api';
import { hasFullSuiteAccess, useAuthStore } from '../store/authStore';
import { getStoredPortalFiaSession } from '../services/portalFiaAuth';
import { BrandLogo } from '../components/BrandLogo';

const PORTAL_FIA_URL = import.meta.env.VITE_PORTAL_FIA_URL || 'https://portal.pollo-fiesta.com';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated, user } = useAuthStore();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ssoLoading, setSsoLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [testLoadingRole, setTestLoadingRole] = useState<string | null>(null);
  const ssoAttemptedRef = useRef(false);

  const getTargetRoute = (authUser: any) =>
    hasFullSuiteAccess(authUser) ? '/' : '/solicitudes';

  const persistPortalSessionIfPresent = (data: any) => {
    if (data?.portalAccessToken && data?.portalUser) {
      localStorage.setItem(
        'portal_fia_session',
        JSON.stringify({
          accessToken: data.portalAccessToken,
          user: data.portalUser,
        }),
      );
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      navigate(getTargetRoute(user), { replace: true });
      return;
    }

    const ott = searchParams.get('ott');
    const userId = searchParams.get('userId');
    if (!ott || !userId || ssoAttemptedRef.current) return;

    ssoAttemptedRef.current = true;
    setSsoLoading(true);
    setError(null);

    const runSso = async () => {
      try {
        const res = await api.post('/auth/portal-sso', {
          userId: Number(userId),
          ott,
        });
        const token = res.data.token || res.data.accessToken;
        persistPortalSessionIfPresent(res.data);
        login(token, res.data.user);
        navigate(getTargetRoute(res.data.user), { replace: true });
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
            'No se pudo validar tu sesión desde el Portal FIA. Intenta ingresar nuevamente desde el portal.',
        );
      } finally {
        setSsoLoading(false);
      }
    };

    void runSso();
  }, [isAuthenticated, login, navigate, searchParams, user]);

  const handlePortalAccess = async () => {
    setError(null);
    const storedPortal = getStoredPortalFiaSession();

    if (storedPortal?.accessToken) {
      setSsoLoading(true);
      try {
        const res = await api.post('/auth/portal-sso', {
          portalAccessToken: storedPortal.accessToken,
        });
        const token = res.data.token || res.data.accessToken;
        login(token, res.data.user);
        navigate(getTargetRoute(res.data.user), { replace: true });
        return;
      } catch {
        localStorage.removeItem('portal_fia_session');
      } finally {
        setSsoLoading(false);
      }
    }

    window.location.href = PORTAL_FIA_URL;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFormLoading(true);

    try {
      const res = await api.post('/auth/login', { correo, password });
      const token = res.data.token || res.data.accessToken;
      persistPortalSessionIfPresent(res.data);
      login(token, res.data.user);
      navigate(getTargetRoute(res.data.user), { replace: true });
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Error al iniciar sesión. Verifica tus credenciales.',
      );
    } finally {
      setFormLoading(false);
    }
  };

  const handleTestLogin = async (roleLabel: string, testCorreo: string, testPass: string) => {
    setError(null);
    setTestLoadingRole(roleLabel);

    try {
      const res = await api.post('/auth/login', { correo: testCorreo, password: testPass });
      const token = res.data.token || res.data.accessToken;
      persistPortalSessionIfPresent(res.data);
      login(token, res.data.user);
      navigate(getTargetRoute(res.data.user), { replace: true });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          `No se pudo iniciar la sesión de prueba (${roleLabel}).`,
      );
    } finally {
      setTestLoadingRole(null);
    }
  };

  const busy = ssoLoading || formLoading || Boolean(testLoadingRole);

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center p-4">
      <main className="w-full max-w-md">
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] overflow-hidden shadow-sm">
          {/* Franja superior corporativa FIA 2D */}
          <div className="h-1.5 w-full flex" aria-hidden="true">
            <div className="flex-1 bg-[#DD1A2B]" />
            <div className="w-24 bg-[#F8C901]" />
            <div className="flex-1 bg-[#1E2956]" />
          </div>

          <div className="p-6 sm:p-8">
            {/* Brand Logo & Title */}
            <div className="text-center mb-6">
              <div className="flex justify-center mb-4">
                <BrandLogo size="lg" />
              </div>
              <h1 className="text-2xl font-black text-[#141D3B] tracking-tight">Pollo Fiesta S.A.</h1>
              <p className="text-xs text-[#52607A] font-semibold mt-1 uppercase tracking-wider">
                FIA • Suite de Sistemas TI &amp; Mesa de Ayuda
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-semibold flex items-center gap-3"
              >
                <AlertCircle className="w-5 h-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Acceso principal mediante Portal FIA */}
            <div className="p-4 rounded-xl bg-[#F4F6FB] border border-[#CBD5E1] space-y-3 text-center">
              <p className="text-xs text-[#334155] font-medium leading-relaxed">
                El acceso oficial se realiza mediante el{' '}
                <strong className="text-[#141D3B]">Portal FIA</strong>.
              </p>

              <button
                type="button"
                onClick={handlePortalAccess}
                disabled={busy}
                className="w-full min-h-[44px] bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white font-black py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-wider disabled:opacity-60 cursor-pointer"
              >
                {ssoLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Validando acceso con Portal FIA...</span>
                  </>
                ) : (
                  <>
                    <span>Ingresar con Portal FIA</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>

            {/* Login de Prueba (Desarrollo) */}
            <div className="mt-6 pt-5 border-t border-[#CBD5E1] space-y-4">
              <p className="text-[11px] font-bold text-[#52607A] uppercase tracking-wider text-center flex items-center justify-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-[#1E2956]" aria-hidden="true" />
                <span>Login de Prueba (Desarrollo)</span>
              </p>

              <form onSubmit={handleFormSubmit} className="space-y-3">
                <div>
                  <label
                    htmlFor="login-usuario"
                    className="block text-[11px] font-bold text-[#334155] uppercase tracking-wider mb-1.5"
                  >
                    Usuario Portal FIA o Correo
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#52607A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      id="login-usuario"
                      type="text"
                      autoComplete="username"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      required
                      placeholder="mtellez o usuario@pollofiesta.com"
                      className="w-full min-h-[40px] bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#1E2956] focus:bg-[#F8FAFC] rounded-xl pl-10 pr-4 py-2 text-xs text-[#141D3B] placeholder-[#52607A] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-[11px] font-bold text-[#334155] uppercase tracking-wider mb-1.5"
                  >
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#52607A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full min-h-[40px] bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#1E2956] focus:bg-[#F8FAFC] rounded-xl pl-10 pr-4 py-2 text-xs text-[#141D3B] placeholder-[#52607A] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[40px] bg-[#1E2956] hover:bg-[#141D3B] text-white font-bold py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                >
                  {formLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Ingresando...</span>
                    </>
                  ) : (
                    <>
                      <span>Ingresar (Prueba)</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTestLogin('Admin TI', 'admin@pollofiesta.com', 'Admin2026*')}
                  className="min-h-[38px] p-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] hover:border-[#1E2956] text-[11px] font-bold text-[#141D3B] transition-colors text-center cursor-pointer disabled:opacity-50"
                >
                  {testLoadingRole === 'Admin TI' ? 'Entrando...' : 'Admin TI'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTestLogin('Técnico', 'soporte@pollofiesta.com', 'Tecnico2026*')}
                  className="min-h-[38px] p-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] hover:border-[#1E2956] text-[11px] font-bold text-[#141D3B] transition-colors text-center cursor-pointer disabled:opacity-50"
                >
                  {testLoadingRole === 'Técnico' ? 'Entrando...' : 'Técnico'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTestLogin('Solicitante', 'auditoria@pollofiesta.com', 'Auditor2026*')}
                  className="min-h-[38px] p-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] border border-[#CBD5E1] hover:border-[#1E2956] text-[11px] font-bold text-[#141D3B] transition-colors text-center cursor-pointer disabled:opacity-50"
                >
                  {testLoadingRole === 'Solicitante' ? 'Entrando...' : 'Solicitante'}
                </button>
              </div>
            </div>

            {/* Direct access to Public Requests Portal */}
            <div className="mt-5 pt-5 border-t border-[#CBD5E1]">
              <button
                type="button"
                onClick={() => navigate('/solicitudes')}
                className="w-full p-3 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] hover:border-[#1E2956] border border-[#CBD5E1] text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Headset className="w-4 h-4 text-[#1E2956] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#141D3B]">
                    ¿Necesitas reportar una falla o requerimiento?{' '}
                    <span className="text-[#DD1A2B] font-bold">Ir al Portal de Solicitudes TI</span>
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#1E2956] shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
