import { withAuth } from 'next-auth/middleware';
export default withAuth({ pages: { signIn: '/login' } });
export const config = { matcher: ['/((?!login|register|reset|api|_next|favicon|manifest|icon).*)'] };
