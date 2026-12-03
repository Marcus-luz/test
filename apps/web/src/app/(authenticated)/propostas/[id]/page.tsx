import { PropostaDetalhe } from '@/features/propostas/proposta-detalhe';

export default async function PropostaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PropostaDetalhe key={id} id={id} />;
}
