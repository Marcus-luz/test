import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export type ArquivoEnviado = { originalname: string; mimetype: string; buffer: Buffer };

export function corrigirNomeArquivo(nome: string): string {
  // Multer interpreta como Latin-1 os bytes UTF-8 do filename multipart.
  // Só convertemos quando os bytes formam UTF-8 válido, preservando nomes já corretos.
  if (Array.from(nome).some((letra) => letra.codePointAt(0)! > 255)) return nome;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(nome, 'latin1'));
  } catch {
    return nome;
  }
}

export function limiteUpload() {
  const limite = Number(process.env.UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
  if (!Number.isSafeInteger(limite) || limite < 1 || limite > 2147483647) {
    throw new Error('UPLOAD_MAX_BYTES deve ser um inteiro positivo válido.');
  }
  return limite;
}

@Injectable()
export class ArquivosPropostas {
  private readonly pasta = resolve(process.env.UPLOAD_DIR || '.uploads-propostas');
  private readonly logger = new Logger(ArquivosPropostas.name);

  validar(arquivo?: ArquivoEnviado) {
    if (!arquivo?.buffer.length || arquivo.buffer.length > limiteUpload()) {
      throw new BadRequestException('Envie um arquivo dentro do limite configurado.');
    }
    // PENDENTE: confirmar os formatos permitidos. Por enquanto, somente PDF.
    const nome = Array.from(corrigirNomeArquivo(arquivo.originalname).split(/[\\/]/).pop() ?? '')
      .filter((letra) => letra.charCodeAt(0) >= 32 && letra.charCodeAt(0) !== 127)
      .join('');
    if (
      !/\.pdf$/i.test(nome) ||
      nome.length > 255 ||
      arquivo.mimetype !== 'application/pdf' ||
      !/^%PDF-[12]\.\d/.test(arquivo.buffer.subarray(0, 8).toString('ascii'))
    ) {
      throw new BadRequestException('Envie um PDF com extensão, tipo e assinatura compatíveis.');
    }
    return {
      nomeArquivo: nome,
      tipoMime: 'application/pdf',
      tamanhoBytes: arquivo.buffer.length,
      hashSha256: this.hash(arquivo.buffer),
    };
  }

  private hash(buffer: Buffer) {
    return createHash('sha256').update(buffer).digest('hex');
  }

  async gravar(id: string, buffer: Buffer) {
    await mkdir(this.pasta, { recursive: true, mode: 0o700 });
    await writeFile(resolve(this.pasta, id), buffer, { flag: 'wx', mode: 0o600 });
  }

  async ler(id: string, hash: string) {
    const buffer = await readFile(resolve(this.pasta, id)).catch((erro: NodeJS.ErrnoException) => {
      if (erro.code === 'ENOENT') throw new NotFoundException('Arquivo indisponível.');
      throw erro;
    });
    if (this.hash(buffer) !== hash) throw new NotFoundException('Arquivo indisponível.');
    return buffer;
  }

  async remover(id: string) {
    await rm(resolve(this.pasta, id), { force: true }).catch(() => {
      this.logger.warn(`Não foi possível limpar o arquivo ${id}.`);
    });
  }
}
