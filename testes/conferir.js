// Confere a saída do programa com a resposta esperada da professora, linha por linha.
// Uso, da raiz do repositório: node testes/conferir.js [alternativa|final]   (sem nome = alternativa)
const fs = require('fs');
const { spawnSync } = require('child_process');

const versao = process.argv[2] === 'final' ? 'final' : 'alternativa';
const linhas = (texto) => texto.trimEnd().split(/\r?\n/);

// executar.txt: 1ª linha compila, 2ª roda a alternativa, 3ª roda a final
const executar = fs.readFileSync('executar.txt', 'utf8').split(/\r?\n/);
const comando = executar[versao === 'alternativa' ? 1 : 2].replace('{arquivo}', 'testes/pequeno.txt');

const resultado = spawnSync(comando, { shell: true, encoding: 'utf8' });
if (resultado.status !== 0) {
  console.log(`O programa terminou com erro (código ${resultado.status}):`);
  console.log(resultado.stderr);
  process.exit(1);
}

const saida = linhas(resultado.stdout);
const esperado = linhas(fs.readFileSync('testes/pequeno_esperado.txt', 'utf8'));

// Nas linhas de ROTA, o enunciado aceita qualquer caminho de menor tempo.
// Por isso elas não são comparadas texto a texto: confere-se o tempo e se o caminho é válido.
const rotas = rotasDoArquivo();

let diferencas = 0;
for (let i = 0; i < Math.max(saida.length, esperado.length); i++) {
  const ok = rotas.has(i) ? rotaValida(saida[i], esperado[i], rotas.get(i)) : saida[i] === esperado[i];
  if (!ok) {
    diferencas++;
    console.log(`linha ${i + 1}: esperado "${esperado[i]}", saiu "${saida[i]}"`);
  }
}
console.log(`${versao}: ${diferencas} diferença(s) em ${esperado.length} linhas esperadas`);
process.exitCode = diferencas === 0 ? 0 : 1;

// Anda pelos comandos do pequeno.txt junto com a resposta esperada para saber em que
// linha cai a resposta de cada ROTA e como estava o mapa (trechos e alagamentos) naquele momento.
function rotasDoArquivo() {
  const comandos = fs.readFileSync('testes/pequeno.txt', 'utf8').split(/\r?\n/)
    .filter((l) => l.trim() !== '' && !l.trim().startsWith('#'))
    .map((l) => l.trim().split(/\s+/));
  const chave = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const trechos = new Map(); // chave -> { minutos, alagado }
  const posicoes = new Map(); // linha da resposta -> { a, b, trechos naquele momento }
  let i = 0;
  for (const [op, a, b, minutos] of comandos) {
    if (op === 'ISOLADOS') { i += 1 + Number(esperado[i]); continue; } // a contagem e depois k códigos
    if (op === 'TRECHO' && esperado[i] === 'OK') trechos.set(chave(a, b), { minutos: Number(minutos), alagado: false });
    if (op === 'ALAGA' && esperado[i] === 'OK') trechos.get(chave(a, b)).alagado = true;
    if (op === 'LIBERA' && esperado[i] === 'OK') trechos.get(chave(a, b)).alagado = false;
    if (op === 'ROTA' && /^\d+ /.test(esperado[i])) {
      const copia = new Map([...trechos].map(([k, v]) => [k, { ...v }]));
      posicoes.set(i, { a, b, trechos: copia, chave });
    }
    i += 1;
  }
  return posicoes;
}

// Uma ROTA está certa se o tempo é o esperado, começa em a, termina em b,
// só usa trechos que existem e não estão alagados, e a soma dos minutos dá o tempo.
function rotaValida(linhaSaida, linhaEsperada, { a, b, trechos, chave }) {
  if (linhaSaida === undefined) return false;
  const [tempo, ...caminho] = linhaSaida.split(' ');
  if (tempo !== linhaEsperada.split(' ')[0]) return false;
  if (caminho[0] !== a || caminho[caminho.length - 1] !== b) return false;
  let soma = 0;
  for (let k = 0; k + 1 < caminho.length; k++) {
    const trecho = trechos.get(chave(caminho[k], caminho[k + 1]));
    if (!trecho || trecho.alagado) return false;
    soma += trecho.minutos;
  }
  return soma === Number(tempo);
}
