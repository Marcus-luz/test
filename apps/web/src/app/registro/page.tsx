import { Suspense } from 'react';
import { RegistroForm } from '@/features/auth/registro-form';

export default function RegistroPage() {
  return (
    <Suspense fallback={<p>Carregando cadastro…</p>}>
      <RegistroForm />
    </Suspense>
  );
}
