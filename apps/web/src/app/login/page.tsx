import { Suspense } from 'react';
import { LoginContent } from '@/features/auth/login-content';

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <LoginContent />
    </Suspense>
  );
}
