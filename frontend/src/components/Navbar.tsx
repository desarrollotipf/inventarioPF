import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Store,
  Laptop,
  Video,
  Wrench,
  FileSpreadsheet,
  Search,
  X,
  Headset,
  ClipboardPlus,
  LogOut,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { CardNav, CardNavItem } from './CardNav';
import { GlobalSearchDropdown, GlobalSearchResults } from './GlobalSearchDropdown';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLFormElement>(null);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Query global search across all lists
  const { data: searchResults, isLoading } = useQuery<GlobalSearchResults>({
    queryKey: ['globalSearchNavbar', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery) return null;
      const res = await api.get('/catalogos/global-search', {
        params: { q: debouncedQuery },
      });
      return res.data;
    },
    enabled: Boolean(debouncedQuery),
    staleTime: 1000 * 30, // 30s cache
  });

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const cardNavItems: CardNavItem[] = [
    {
      to: '/',
      label: 'Dashboard',
      badge: 'Métricas TI',
      description: 'Consola unificada con KPIs, mesa de ayuda, distribución de equipos y estados.',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      to: '/mesa-ayuda',
      label: 'Mesa de Ayuda',
      badge: 'Soporte & Tickets',
      description: 'Gestión de solicitudes, asignación a técnicos y línea de vida por ticket.',
      icon: Headset,
    },
    {
      to: '/inventario-ti',
      label: 'Sedes TI',
      badge: '138 Equipos',
      description: 'Parque de cómputo en sedes administrativas y plantas de beneficio.',
      icon: Laptop,
    },
    {
      to: '/pdv',
      label: 'Puntos de Venta',
      badge: '22 Tiendas',
      description: 'Dotación completa: cajas POS, impresoras, básculas, cajones y AnyDesk.',
      icon: Store,
    },
    {
      to: '/cctv',
      label: 'CCTV & Seguridad',
      badge: 'Canales DVR',
      description: 'Monitoreo de DVRs, cámaras IP y análogas en cada punto de venta.',
      icon: Video,
    },
    {
      to: '/mantenimientos',
      label: 'Mantenimientos',
      badge: 'Soporte',
      description: 'Gestión de mantenimientos preventivos, correctivos y bitácora técnica.',
      icon: Wrench,
    },
    {
      to: '/import-export',
      label: 'Importar / Exportar',
      badge: 'Excel .xlsx',
      description: 'Carga masiva por archivo Excel y descarga de inventarios consolidados.',
      icon: FileSpreadsheet,
    },
    {
      to: '/solicitudes',
      label: 'Portal Solicitudes',
      badge: 'Autoservicio',
      description: 'Portal público para radicar solicitudes y consultar su línea de vida.',
      icon: ClipboardPlus,
    },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsDropdownOpen(false);
      navigate(`/buscar?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setIsDropdownOpen(false);
  };

  const logoNode = (
    <BrandLogo
      size="sm"
      showText
      title="FIA • Sistemas TI"
      subtitle="Pollo Fiesta S.A."
    />
  );

  const rightContent = (
    <div className="flex items-center gap-2 sm:gap-3">
      {/* Global Unified Search Input with Multi-List Dropdown */}
      <form
        ref={searchContainerRef}
        onSubmit={handleSearchSubmit}
        role="search"
        aria-label="Búsqueda global del sistema"
        className="relative w-28 sm:w-52 md:w-64 lg:w-80"
      >
        <Search className="w-3.5 h-3.5 text-[#52607A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsDropdownOpen(true);
          }}
          onFocus={() => {
            if (searchQuery.trim()) {
              setIsDropdownOpen(true);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsDropdownOpen(false);
            }
          }}
          aria-label="Buscar en Tickets, Sedes, PDVs y CCTV"
          placeholder="Buscar Tickets, Sedes, PDVs..."
          className="w-full min-h-[36px] bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#1E2956] focus:bg-[#F8FAFC] rounded-xl pl-8 pr-8 py-1.5 text-xs text-[#141D3B] placeholder-[#52607A] focus:outline-none transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={handleClearSearch}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#52607A] hover:text-[#141D3B] hover:bg-[#EEF2F8] cursor-pointer"
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        )}

        {/* Multi-list Search Dropdown Panel */}
        <GlobalSearchDropdown
          query={debouncedQuery}
          results={searchResults || null}
          isLoading={isLoading}
          isOpen={isDropdownOpen && Boolean(debouncedQuery)}
          onClose={() => setIsDropdownOpen(false)}
        />
      </form>

      {user && (
        <div className="flex items-center gap-2 pl-2 border-l border-[#CBD5E1]">
          <div className="hidden lg:block text-right">
            <p className="text-[11px] font-bold text-[#141D3B] leading-tight">
              {user.nombre_completo || (user as any).nombre}
            </p>
            <p className="text-[10px] font-bold text-[#DD1A2B] uppercase">{user.rol}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="min-w-[36px] min-h-[36px] p-2 rounded-xl bg-[#EEF2F8] hover:bg-[#DD1A2B] border border-[#CBD5E1] hover:border-[#DD1A2B] text-[#334155] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <CardNav
      logo={logoNode}
      items={cardNavItems}
      rightContent={rightContent}
      ease="power3.out"
    />
  );
};

export default Navbar;
