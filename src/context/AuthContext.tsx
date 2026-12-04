import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
    createDemoUserObject,
    getDemoState,
    isDemoSessionActive,
    resetDemoState,
    setDemoSessionActive,
} from '../lib/demoAccount';

type AuthContextType = {
    session: Session | null;
    user: User | null;
    loading: boolean;
    isDemoMode: boolean;
    enterDemoMode: () => void;
    exitDemoMode: () => void;
    resetDemoMode: () => void;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
    session: null,
    user: null,
    loading: true,
    isDemoMode: false,
    enterDemoMode: () => { },
    exitDemoMode: () => { },
    resetDemoMode: () => { },
    signOut: async () => { },
});

function shouldEagerLoadAuth(): boolean {
    if (typeof window === 'undefined') return false;
    const { pathname, hash, search } = window.location;

    if (
        pathname.startsWith('/dashboard') ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/checkout') ||
        pathname.startsWith('/concierge') ||
        pathname === '/demo'
    ) {
        return true;
    }

    if (
        hash.includes('access_token=') ||
        hash.includes('type=recovery') ||
        search.includes('code=')
    ) {
        return true;
    }

    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
                return true;
            }
        }
    } catch {
        // Storage restricted — treat as anonymous
    }

    return false;
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [realSession, setRealSession] = useState<Session | null>(null);
    const [realUser, setRealUser] = useState<User | null>(null);
    const [isDemoMode, setIsDemoMode] = useState<boolean>(() => isDemoSessionActive());
    const [loading, setLoading] = useState(() => !isDemoSessionActive() && shouldEagerLoadAuth());

    useEffect(() => {
        if (!import.meta.env.VITE_SUPABASE_URL) {
            console.log('Running in MOCK MODE (Auth)');
            setRealSession({ user: { id: 'mock-user-id', email: 'demo@invitaciones.mx' } } as any);
            setRealUser({ id: 'mock-user-id', email: 'demo@invitaciones.mx' } as any);
            setLoading(false);
            return;
        }

        let isMounted = true;
        let started = false;
        let unsubscribe: (() => void) | undefined;
        let fallbackTimer: ReturnType<typeof setTimeout> | undefined;

        const interactionEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown'];

        const cleanupDeferred = () => {
            if (fallbackTimer !== undefined) {
                clearTimeout(fallbackTimer);
                fallbackTimer = undefined;
            }
            for (const evt of interactionEvents) {
                window.removeEventListener(evt, loadAuthClient);
            }
        };

        const loadAuthClient = () => {
            if (started || !isMounted) return;
            started = true;
            cleanupDeferred();

            import('../lib/supabase')
                .then(({ supabase }) => {
                    if (!isMounted) return;

                    // Link de afiliado: con sesión, se registra en la cuenta quién trajo al usuario
                    const registrarRef = (userId?: string) => {
                        if (!userId) return;
                        import('../lib/referido')
                            .then(({ registrarReferidoEnCuenta }) => registrarReferidoEnCuenta(supabase, userId))
                            .catch(() => {});
                    };

                    supabase.auth.getSession().then(({ data: { session } }) => {
                        if (!isMounted) return;
                        setRealSession(session);
                        setRealUser(session?.user ?? null);
                        setLoading(false);
                        registrarRef(session?.user?.id);
                    });

                    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
                        if (!isMounted) return;
                        setRealSession(session);
                        setRealUser(session?.user ?? null);
                        if (event === 'SIGNED_IN') registrarRef(session?.user?.id);
                        // Si un usuario real inicia sesión, salimos automáticamente de modo demo
                        if (event === 'SIGNED_IN' && session?.user) {
                            setDemoSessionActive(false);
                            setIsDemoMode(false);
                        }
                        setLoading(false);
                    });

                    unsubscribe = () => subscription.unsubscribe();
                })
                .catch((err) => {
                    console.error('Failed to load auth client:', err);
                    if (isMounted) setLoading(false);
                });
        };

        if (shouldEagerLoadAuth()) {
            loadAuthClient();
        } else {
            setLoading(false);
            for (const evt of interactionEvents) {
                window.addEventListener(evt, loadAuthClient, { once: true, passive: true });
            }
            fallbackTimer = setTimeout(loadAuthClient, 4500);
        }

        return () => {
            isMounted = false;
            cleanupDeferred();
            if (unsubscribe) unsubscribe();
        };
    }, []);

    const enterDemoMode = useCallback(() => {
        setDemoSessionActive(true);
        getDemoState();
        setIsDemoMode(true);
        setLoading(false);
    }, []);

    const exitDemoMode = useCallback(() => {
        setDemoSessionActive(false);
        setIsDemoMode(false);
    }, []);

    const resetDemoMode = useCallback(() => {
        resetDemoState();
    }, []);

    const signOut = useCallback(async () => {
        if (isDemoMode) {
            setDemoSessionActive(false);
            setIsDemoMode(false);
            return;
        }
        const { supabase } = await import('../lib/supabase');
        await supabase.auth.signOut();
    }, [isDemoMode]);

    // Mientras isDemoMode está activo, nunca exponemos ni tocamos la sesión real de Supabase
    const demoUser = isDemoMode ? createDemoUserObject() : null;
    const effectiveUser: User | null = isDemoMode ? demoUser : realUser;
    const effectiveSession: Session | null = isDemoMode
        ? ({ user: demoUser, access_token: 'demo-sandbox-token' } as any)
        : realSession;

    return (
        <AuthContext.Provider
            value={{
                session: effectiveSession,
                user: effectiveUser,
                loading: isDemoMode ? false : loading,
                isDemoMode,
                enterDemoMode,
                exitDemoMode,
                resetDemoMode,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
