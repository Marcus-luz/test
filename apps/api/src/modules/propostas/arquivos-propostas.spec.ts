import { ArquivosPropostas, corrigirNomeArquivo } from './arquivos-propostas';

describe('Nome de arquivo multipart', () => {
  it('recupera os bytes UTF-8 interpretados como Latin-1', () => {
    const original = 'Avaliação 4 (1).pdf';
    const recebido = Buffer.from(original, 'utf8').toString('latin1');
    expect(corrigirNomeArquivo(recebido)).toBe(original);
    const metadados = new ArquivosPropostas().validar({
      originalname: recebido,
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%%EOF'),
    });
    expect(metadados.nomeArquivo).toBe(original);
    expect(encodeURIComponent(metadados.nomeArquivo)).toContain('Avalia%C3%A7%C3%A3o');
  });

  it.each(['Avaliação.pdf', 'arquivo.pdf', '研究.pdf', '😀.pdf'])(
    'preserva o nome já correto %s',
    (nome) => expect(corrigirNomeArquivo(nome)).toBe(nome),
  );
});
