import Image from 'next/image';
import Link from 'next/link';

export function AuthImagePanel() {
  return (
    <aside className="relative hidden min-h-svh overflow-hidden bg-[#04150d] lg:col-span-5 lg:block">
      <Image
        src="/LoginPage.png"
        alt=""
        fill
        sizes="(min-width: 1024px) 42vw, 0px"
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/25"
      />
      <div className="absolute inset-0 flex flex-col items-start justify-between p-8 text-white">
        <Link
          href="/"
          className="rounded-md bg-black/40 px-3 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-xs transition hover:bg-black/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <span aria-hidden="true">← </span>
          Voltar para o início
        </Link>
        <p className="text-xs text-white/80">Portal de Editais · PampaTec</p>
      </div>
    </aside>
  );
}
