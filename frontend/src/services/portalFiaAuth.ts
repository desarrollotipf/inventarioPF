import axios from 'axios';

export interface PortalFiaUser {
  id: number;
  username: string;
  email?: string | null;
  rol?: string | null;
  area?: string | null;
  cargo?: string | null;
  nombre?: string | null;
}

export interface PortalFiaSession {
  accessToken: string;
  refreshToken?: string;
  user: PortalFiaUser;
}

export interface PortalFiaExtraProfile {
  telefono?: string;
  sedeId?: string;
  ubicacion?: string;
  area?: string;
  correo?: string;
}

const PORTAL_FIA_API_URL =
  import.meta.env.VITE_PORTAL_FIA_API_URL ||
  'https://portal-login-backend-d9hhdshme0hsagdc.brazilsouth-01.azurewebsites.net';

const SESSION_STORAGE_KEY = 'portal_fia_session';
const PROFILE_STORAGE_PREFIX = 'portal_fia_profile_';

// Lock en memoria por OTT para evitar doble consumo en React StrictMode
const inflightOttRedeem = new Map<string, Promise<PortalFiaUser | null>>();

export function getStoredPortalFiaSession(): PortalFiaSession | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw || raw === 'undefined' || raw === 'null') return null;
  try {
    return JSON.parse(raw) as PortalFiaSession;
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

function savePortalFiaSession(session: PortalFiaSession) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function getPortalFiaExtraProfile(userId: number | string): PortalFiaExtraProfile {
  const raw = localStorage.getItem(`${PROFILE_STORAGE_PREFIX}${userId}`);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as PortalFiaExtraProfile;
  } catch {
    return {};
  }
}

export function savePortalFiaExtraProfile(
  userId: number | string,
  profile: PortalFiaExtraProfile,
) {
  const prev = getPortalFiaExtraProfile(userId);
  const merged: PortalFiaExtraProfile = {
    ...prev,
    ...Object.fromEntries(
      Object.entries(profile).filter(([, value]) => typeof value === 'string' && value.trim() !== ''),
    ),
  };
  localStorage.setItem(`${PROFILE_STORAGE_PREFIX}${userId}`, JSON.stringify(merged));
}

function cleanOttFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('ott') && !url.searchParams.has('userId')) return;
    url.searchParams.delete('ott');
    url.searchParams.delete('userId');
    const cleanSearch = url.searchParams.toString();
    const nextUrl = `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${url.hash}`;
    window.history.replaceState({}, document.title, nextUrl);
  } catch {
    // Ignorar en entornos sin window.history
  }
}

async function redeemPortalFiaOtt(userId: number, ott: string): Promise<PortalFiaUser | null> {
  const existing = inflightOttRedeem.get(ott);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await axios.post<PortalFiaSession>(
        `${PORTAL_FIA_API_URL}/api/auth/ott/redeem`,
        { userId, ott },
        { timeout: 10000 },
      );

      if (res.data?.accessToken && res.data?.user) {
        savePortalFiaSession(res.data);
        cleanOttFromUrl();
        return res.data.user;
      }
      return null;
    } catch {
      cleanOttFromUrl();
      return null;
    }
  })();

  inflightOttRedeem.set(ott, promise);
  return promise;
}

export async function resolvePortalFiaUser(
  searchParams?: URLSearchParams,
): Promise<PortalFiaUser | null> {
  const params = searchParams || new URLSearchParams(window.location.search);
  const ott = params.get('ott');
  const userIdParam = params.get('userId');

  if (ott && userIdParam) {
    const parsedId = Number(userIdParam);
    if (!Number.isNaN(parsedId) && parsedId > 0) {
      const redeemed = await redeemPortalFiaOtt(parsedId, ott);
      if (redeemed) return redeemed;
    }
  }

  const stored = getStoredPortalFiaSession();
  if (!stored) return null;

  if (stored.accessToken) {
    try {
      const res = await axios.get<PortalFiaUser>(`${PORTAL_FIA_API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${stored.accessToken}` },
        timeout: 6000,
      });
      if (res.data?.id) {
        const mergedUser: PortalFiaUser = {
          ...stored.user,
          ...res.data,
          email: res.data.email ?? stored.user.email,
        };
        savePortalFiaSession({ ...stored, user: mergedUser });
        return mergedUser;
      }
    } catch {
      // Fallback silencioso al usuario cacheado si el token expiró o no hay red hacia Azure
    }
  }

  return stored.user || null;
}
