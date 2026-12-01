import { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';

type AuthContextType = {
    session: Session | null;
    user: User | null;
    loading: boolean;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
    session: null,
    user: null,
    loading: true,
    signOut: async () => { },
});

function shouldEagerLoadAuth(): boolean {
    if (typeof window === 'undefined') return false;
    const { pathname, hash, search } = window.location;

    // Always load immediately on authenticated / auth-sensitive routes
    if (
        pathname.startsWith('/dashboard') ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/checkout') ||
        pathname.startsWith('/concierge')
    ) {
        return true;
    }

    // Always load immediately for OAuth / magic-link / password-recovery callbacks
    if (
        hash.includes('access_token=') ||
        hash.includes('type=recovery') ||
        search.includes('code=')
    ) {
        return true;
    }

    // Always load immediately if a Supabase session already exists in localStorage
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
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(() => shouldEagerLoadAuth());

    useEffect(() => {
        // Check for MOCK MODE
        if (!import.meta.env.VITE_SUPABASE_URL) {
            console.log('Running in MOCK MODE (Auth)');
            setSession({ user: { id: 'mock-user-id', email: 'demo@invitaciones.mx' } } as any);
            setUser({ id: 'mock-user-id', email: 'demo@invitaciones.mx' } as any);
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

            // Dynamic import keeps initial landing page bundle completely free of @supabase/supabase-js
            import('../lib/supabase')
                .then(({ supabase }) => {
                    if (!isMounted) return;

                    supabase.auth.getSession().then(({ data: { session } }) => {
                        if (!isMounted) return;
                        setSession(session);
                        setUser(session?.user ?? null);
                        setLoading(false);
                    });

                    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
                        if (!isMounted) return;
                        setSession(session);
                        setUser(session?.user ?? null);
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
            // Anonymous visitor on public page: avoid downloading 166 KB supabase-vendor
            // during initial FCP/LCP/TBT, attach on first interaction or after 4.5s.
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

    const signOut = async () => {
        const { supabase } = await import('../lib/supabase');
        await supabase.auth.signOut();
    };

    return (
        <AuthContext.Provider value={{ session, user, loading, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
