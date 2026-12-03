import type { ReactNode } from 'react';
import { AuthenticatedRoute } from '@/features/auth/authenticated-route';

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return <AuthenticatedRoute>{children}</AuthenticatedRoute>;
}
