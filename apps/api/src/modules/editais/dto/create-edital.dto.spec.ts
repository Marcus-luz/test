import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateEditalDto } from './create-edital.dto';

describe('CreateEditalDto', () => {
  const valido = { codigo: '186/2015', tipo: 'INCUBACAO', titulo: 'Edital de incubação' };

  // Mesmas opções do ValidationPipe global (main.ts).
  const erros = (dados: object) =>
    validateSync(plainToInstance(CreateEditalDto, dados), {
      whitelist: true,
      forbidNonWhitelisted: true,
    }).map((erro) => erro.property);

  it('aceita edital com prazos padrão', () => {
    expect(erros(valido)).toEqual([]);
  });

  it('aceita prazos e notas de corte informados', () => {
    expect(
      erros({ ...valido, prazoRecursoDiasUteis: 5, notaCorteTotalPercentual: 60 }),
    ).toEqual([]);
  });

  it('exige código no formato número/ano e tipo conhecido', () => {
    expect(erros({ ...valido, codigo: 'edital 186', tipo: 'OUTRO' }).sort()).toEqual([
      'codigo',
      'tipo',
    ]);
  });

  it.each([
    ['prazoAgendamentoPitchDias', 0],
    ['prazoRecursoDiasUteis', 1.5],
    ['notaCorteTotalPercentual', 101],
    ['notaCorteCriterioPercentual', -1],
  ])('recusa %s = %p', (campo, valor) => {
    expect(erros({ ...valido, [campo]: valor })).toEqual([campo]);
  });

  it('não aceita definir a situação na criação', () => {
    expect(erros({ ...valido, situacao: 'PUBLICADO' })).toEqual(['situacao']);
  });
});
