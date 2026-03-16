import type { NextAuthConfig } from 'next-auth';
import { NextResponse } from 'next/server';

export const authConfig = {
    pages: {
        signIn: '/login',
    },
    providers: [], // Configured in auth.ts
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isOnAdmin = nextUrl.pathname.startsWith('/admin');
            const isOnMobile = nextUrl.pathname.startsWith('/mobile');
            const isOnLogin = nextUrl.pathname === '/login';
            const isOnRoot = nextUrl.pathname === '/';

            if (isOnAdmin || isOnMobile) {
                if (isLoggedIn) return true;
                return false; // Redirect unauthenticated users to login page
            }

            if (isLoggedIn && (isOnLogin || isOnRoot)) {
                const role = (auth.user as any).role;
                const targetPath = role === 'LEADER' ? '/mobile' : '/admin/dashboard';
                return Response.redirect(new URL(targetPath, nextUrl));
            }

            return true;
        },
        jwt({ token, user }) {
            if (user) {
                token.role = (user as any).role;
                token.id = user.id;
                token.department = (user as any).department;
            }
            return token;
        },
        session({ session, token }) {
            if (token) {
                (session.user as any).role = token.role;
                (session.user as any).id = token.id;
                (session.user as any).department = token.department;
            }
            return session;
        }
    },
} satisfies NextAuthConfig;
