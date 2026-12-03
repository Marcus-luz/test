import Link from 'next/link';

const beneficios = [
  {
    titulo: 'Informações do edital em um só lugar',
    texto:
      'Consulte os editais publicados, leia sobre cada oportunidade e confira as etapas e os critérios de avaliação disponíveis.',
  },
  {
    titulo: 'Tempo para preparar a proposta',
    texto:
      'Salve seu trabalho como rascunho e retome o preenchimento dos dados do empreendimento e da equipe quando puder.',
  },
  {
    titulo: 'Acesso às suas propostas',
    texto:
      'Encontre os seus rascunhos e consulte a situação das propostas enviadas na sua área de trabalho.',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-emerald-950/10 bg-white">
        <div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div>
            <p className="text-xl font-bold tracking-tight text-emerald-950">PampaTec</p>
            <p className="text-xs text-slate-600 sm:text-sm">Portal de Editais</p>
          </div>
          <Link
            href="/login"
            className="rounded-md bg-emerald-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="apresentacao"
          className="grid min-h-[clamp(26rem,68svh,45rem)] place-items-center bg-emerald-950 px-5 py-20 text-center text-white"
        >
          <div className="mx-auto max-w-4xl">
            <h1
              id="apresentacao"
              className="text-3xl leading-tight font-bold tracking-tight sm:text-5xl lg:text-6xl"
            >
              Editais para desenvolver seu empreendimento
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-emerald-100 sm:text-xl">
              Conheça as oportunidades da PampaTec, prepare sua proposta e acompanhe sua
              participação no processo seletivo.
            </p>
          </div>
        </section>

        <section aria-labelledby="sobre" className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 id="sobre" className="text-3xl font-bold tracking-tight text-emerald-950">
            Sobre o portal
          </h2>
          <div className="mt-6 space-y-5 text-base leading-8 text-slate-700 sm:text-lg">
            <p>
              O Portal de Editais PampaTec é o ambiente digital para participar dos processos
              seletivos de incubação e de organização associada da PampaTec. Ele reúne as
              oportunidades publicadas e as informações necessárias para que empreendedores e
              equipes apresentem seus projetos de base tecnológica.
            </p>
            <p>
              Cada edital tem suas próprias condições de participação. Ao acessar o portal, você
              encontra a descrição da oportunidade e pode consultar as etapas e os critérios de
              avaliação cadastrados, conhecendo o processo antes de começar sua proposta.
            </p>
            <p>
              Na área autenticada, a proposta reúne os dados do empreendimento, do responsável, dos
              sócios e dos demais integrantes da equipe. O preenchimento pode ser salvo como
              rascunho e retomado depois, permitindo organizar as informações com tempo antes da
              submissão definitiva.
            </p>
            <p>
              O portal também apoia o trabalho das pessoas responsáveis pela gestão, avaliação e
              acompanhamento das propostas. Cada participante acessa as informações e ações
              correspondentes ao seu perfil, mantendo o processo organizado e o acesso aos dados
              controlado.
            </p>
          </div>
        </section>

        <section aria-labelledby="beneficios" className="bg-emerald-50">
          <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 id="beneficios" className="text-3xl font-bold tracking-tight text-emerald-950">
              O que você pode fazer
            </h2>
            <ul className="mt-8 grid gap-8 md:grid-cols-3">
              {beneficios.map(({ titulo, texto }) => (
                <li key={titulo} className="border-t border-emerald-800/30 pt-5">
                  <h3 className="text-lg font-semibold text-emerald-950">{titulo}</h3>
                  <p className="mt-3 leading-relaxed text-slate-700">{texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section
          aria-labelledby="como-participar"
          className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <h2 id="como-participar" className="text-3xl font-bold tracking-tight text-emerald-950">
            Como participar
          </h2>
          <p className="mt-6 max-w-3xl text-base leading-8 text-slate-700 sm:text-lg">
            A participação começa pela escolha de uma oportunidade compatível com seu projeto. As
            condições e os documentos necessários são definidos em cada edital.
          </p>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2">
            <li className="flex min-w-0 flex-col rounded-xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-lg font-semibold text-emerald-950">Crie sua conta</h3>
              <p className="mt-3 leading-7 text-slate-600">
                Use Entrar no cabeçalho. No primeiro acesso, crie uma conta ou continue com o Google
                para concluir seu cadastro.
              </p>
            </li>
            <li className="flex min-w-0 flex-col rounded-xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-lg font-semibold text-emerald-950">Conheça o edital</h3>
              <p className="mt-3 leading-7 text-slate-600">
                Consulte as oportunidades publicadas e leia os critérios, as etapas e as condições
                de participação.
              </p>
            </li>
            <li className="flex min-w-0 flex-col rounded-xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-lg font-semibold text-emerald-950">Prepare sua proposta</h3>
              <p className="mt-3 leading-7 text-slate-600">
                Reúna os dados do empreendimento, da equipe e os documentos exigidos. Salve um
                rascunho para continuar depois.
              </p>
            </li>
            <li className="flex min-w-0 flex-col rounded-xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-lg font-semibold text-emerald-950">Envie e acompanhe</h3>
              <p className="mt-3 leading-7 text-slate-600">
                Revise as informações antes do envio definitivo. Guarde o protocolo e acompanhe a
                situação na sua área de trabalho.
              </p>
            </li>
          </ol>
        </section>
      </main>

      <footer className="bg-[#062b24] text-emerald-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-12 md:py-16">
          <section aria-labelledby="contatos-rodape">
            <h2 id="contatos-rodape" className="text-base font-semibold text-white">
              Contatos
            </h2>
            <address className="mt-5 space-y-3 text-sm leading-6 not-italic text-emerald-50/85">
              <p>
                Parque Científico e Tecnológico do Pampa
                <br />
                Av. Tiarajú, 1.406 · Bairro Ibirapuitã
                <br />
                Alegrete, RS · CEP 97546-550
              </p>
              <p>
                <a
                  href="tel:+555534218417"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  (55) 3421-8417
                </a>
              </p>
              <p>
                <a
                  href="mailto:pampatec@unipampa.edu.br"
                  className="break-words hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  pampatec@unipampa.edu.br
                </a>
              </p>
            </address>
          </section>
          <nav aria-labelledby="institucional-rodape">
            <h2 id="institucional-rodape" className="text-base font-semibold text-white">
              Links institucionais
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-emerald-50/85">
              <li>
                <a
                  href="https://sites.unipampa.edu.br/pampatec/"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  PampaTec
                </a>
              </li>
              <li>
                <a
                  href="https://unipampa.edu.br/portal/"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  Universidade Federal do Pampa
                </a>
              </li>
              <li>
                <a
                  href="https://sites.unipampa.edu.br/pampatec/contatos/"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  Fale com a PampaTec
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="portal-rodape">
            <h2 id="portal-rodape" className="text-base font-semibold text-white">
              O portal
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-emerald-50/85">
              <li>
                <a
                  href="#como-participar"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  Como participar
                </a>
              </li>
              <li>
                <a
                  href="#sobre"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  Sobre o portal
                </a>
              </li>
              <li>
                <a
                  href="#beneficios"
                  className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  O que você pode fazer
                </a>
              </li>
            </ul>
            <p className="mt-6 text-sm leading-6 text-emerald-50/70">
              Portal de Editais PampaTec
              <br />
              Empreendedorismo e inovação.
            </p>
          </nav>
        </div>
        <div className="border-t border-white/15">
          <p className="mx-auto max-w-6xl px-5 py-5 text-xs leading-5 text-emerald-50/65 sm:px-8">
            © {new Date().getFullYear()} · Portal de Editais PampaTec
          </p>
        </div>
      </footer>
    </div>
  );
}
