import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';

import { ROUTE_TAB, TAB_ROOT, type Route, type RouteName, type RouteParams, type TabKey } from './routes';

type NavigateArgs<K extends RouteName> = RouteParams[K] extends undefined
  ? [name: K]
  : [name: K, params: RouteParams[K]];

interface Navigation {
  route: Route;
  tab: TabKey;
  canGoBack: boolean;
  navigate: <K extends RouteName>(...args: NavigateArgs<K>) => void;
  replace: <K extends RouteName>(...args: NavigateArgs<K>) => void;
  goBack: () => void;
  /** Quita `count` pantallas y abre otra (ej. al terminar un flujo de captura). */
  popThenNavigate: <K extends RouteName>(count: number, ...args: NavigateArgs<K>) => void;
  switchTab: (tab: TabKey) => void;
}

const NavCtx = createContext<Navigation | null>(null);

const HOME: Route = { name: 'Dashboard', params: undefined };

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<Route[]>([HOME]);
  const route = stack[stack.length - 1];

  const navigate = useCallback((name: RouteName, params?: unknown) => {
    setStack((s) => [...s, { name, params } as Route]);
  }, []);

  const replace = useCallback((name: RouteName, params?: unknown) => {
    setStack((s) => [...s.slice(0, -1), { name, params } as Route]);
  }, []);

  const goBack = useCallback(() => {
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  }, []);

  const popThenNavigate = useCallback((count: number, name: RouteName, params?: unknown) => {
    setStack((s) => [...s.slice(0, Math.max(1, s.length - count)), { name, params } as Route]);
  }, []);

  const switchTab = useCallback((tab: TabKey) => {
    const root: Route = { name: TAB_ROOT[tab], params: undefined } as Route;
    // Inicio siempre es la base; las demás pestañas se apilan sobre Inicio
    // para que el botón Atrás de Android regrese al Dashboard.
    setStack(tab === 'inicio' ? [HOME] : [HOME, root]);
  }, []);

  // Botón físico "Atrás" de Android.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, goBack]);

  const value = useMemo<Navigation>(
    () => ({
      route,
      tab: ROUTE_TAB[route.name],
      canGoBack: stack.length > 1,
      navigate: navigate as Navigation['navigate'],
      replace: replace as Navigation['replace'],
      goBack,
      popThenNavigate: popThenNavigate as Navigation['popThenNavigate'],
      switchTab,
    }),
    [route, stack.length, navigate, replace, goBack, popThenNavigate, switchTab],
  );

  return <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;
}

export function useNavigation(): Navigation {
  const ctx = useContext(NavCtx);
  if (!ctx) throw new Error('useNavigation debe usarse dentro de NavigationProvider');
  return ctx;
}

/** Parámetros tipados de la ruta actual. */
export function useRouteParams<K extends RouteName>(_name: K): RouteParams[K] {
  return useNavigation().route.params as RouteParams[K];
}
