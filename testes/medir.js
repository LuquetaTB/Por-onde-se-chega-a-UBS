// Roda cada arquivo de carga 3 vezes (limite de 5 minutos por execução), grava cada
// execução em medicoes/medicoes.csv e monta a Tabela de medições com a mediana.
// Uso, da raiz do repositório: node testes/medir.js [alternativa|final]   (sem nome = alternativa)
// Memória: pico de memória residente do processo, medido pelo /usr/bin/time (Linux, pacote "time").
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const versao = process.argv[2] === 'final' ? 'final' : 'alternativa';
const EXECUCOES = 3;
const LIMITE_S = 300;
const CSV = 'medicoes/medicoes.csv';
const CABECALHO = 'arquivo;versao;execucao;tempo_ms;memoria_mb';

// executar.txt: 1ª linha compila, 2ª roda a alternativa, 3ª roda a final
const modelo = fs.readFileSync('executar.txt', 'utf8').split(/\r?\n/)[versao === 'alternativa' ? 1 : 2];

const cargas = fs.readdirSync('testes/cargas').filter((f) => /^carga_.*\.txt$/.test(f)).sort();
const arquivoMemoria = path.join(os.tmpdir(), 'memoria_p3.txt');

// mantém as linhas da outra versão e substitui as desta
const anteriores = fs.existsSync(CSV)
  ? fs.readFileSync(CSV, 'utf8').split(/\r?\n/).slice(1).filter((l) => l && l.split(';')[1] !== versao)
  : [];
const novas = [];

for (const carga of cargas) {
  for (let execucao = 1; execucao <= EXECUCOES; execucao++) {
    const programa = modelo.replace('{arquivo}', `testes/cargas/${carga}`);
    const comando = `/usr/bin/time -f %M -o "${arquivoMemoria}" timeout ${LIMITE_S} ${programa} > /dev/null`;
    const resultado = spawnSync(comando, { shell: true, encoding: 'utf8' });

    let tempo = 'NAO_TERMINOU';
    let memoria = 'NAO_TERMINOU';
    if (resultado.status !== 124) { // 124 = o timeout interrompeu o programa
      const achou = (resultado.stderr || '').match(/TEMPO_MS (\d+(\.\d+)?)/);
      if (resultado.status !== 0 || !achou) {
        console.error(`Falhou em ${carga}, execução ${execucao}:\n${resultado.stderr}`);
        process.exit(1);
      }
      tempo = achou[1];
      const kb = Number(fs.readFileSync(arquivoMemoria, 'utf8').trim().split(/\s+/).pop());
      memoria = (kb / 1024).toFixed(1);
    }
    console.log(`${carga} ${versao} execução ${execucao}: tempo_ms=${tempo} memoria_mb=${memoria}`);
    novas.push(`${carga};${versao};${execucao};${tempo};${memoria}`);
  }
}

const todas = [...anteriores, ...novas];
fs.writeFileSync(CSV, [CABECALHO, ...todas].join('\n') + '\n');

// Tabela de medições do relatório: mediana das três execuções,
// ou NAO_TERMINOU se alguma das três não terminou.
function mediana(arquivo, versaoTabela, coluna) {
  const valores = todas.map((l) => l.split(';'))
    .filter((c) => c[0] === arquivo && c[1] === versaoTabela)
    .map((c) => c[coluna]);
  if (valores.length === 0) return '-';
  if (valores.includes('NAO_TERMINOU')) return 'NAO_TERMINOU';
  const numeros = valores.map(Number).sort((a, b) => a - b);
  return String(numeros[Math.floor(numeros.length / 2)]);
}

console.log('\n| Arquivo | Tempo da alternativa (ms) | Tempo da final (ms) | Memória da alternativa (MB) | Memória da final (MB) |');
console.log('|---|---|---|---|---|');
for (const carga of cargas) {
  console.log(`| ${carga} | ${mediana(carga, 'alternativa', 3)} | ${mediana(carga, 'final', 3)} | ${mediana(carga, 'alternativa', 4)} | ${mediana(carga, 'final', 4)} |`);
}
