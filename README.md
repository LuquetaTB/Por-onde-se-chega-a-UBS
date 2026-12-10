# Quando chove, por onde se chega à UBS? (Problema 3)

Sistema que guarda o mapa a pé da Vila Nova Esperança (pontos, UBS e trechos de rua com os minutos de caminhada) e responde, com o estado das ruas naquele momento, às perguntas da associação de moradores: PASSOS, TEMPO, ROTA, UBSPROX, ISOLADOS e CRITICOS.

## Linguagem e versão

| Versão | Pasta | Linguagem | Compilador |
|---|---|---|---|
| Alternativa (descartada) | `alternativa/` | C | gcc 16.2.1 (Red Hat 16.2.1-3) |
| Final | `final/` | C | gcc 16.2.1 (Red Hat 16.2.1-3) |

Os scripts de teste e medição usam Node.js v22.23.4.

## Como compilar e executar

Os comandos estão no `executar.txt`: a primeira linha compila, a segunda roda a alternativa e a terceira roda a final. Da raiz do repositório:

```
gcc -O2 -o "alternativa/alternativa.exe" "alternativa/alternativa.c" && gcc -O2 -o "final/final.exe" "final/final.c"
"alternativa/alternativa.exe" caminho/do/arquivo.txt
"final/final.exe" caminho/do/arquivo.txt
```

## Comandos que geram cada tabela do relatório

Antes, compilar com a primeira linha do `executar.txt`.

| Tabela do relatório | Comando |
|---|---|
| Conferência com o croqui (seção 5) | `node testes/conferir.js alternativa` e `node testes/conferir.js final` |
| Conferência do CRITICOS (seção 5) | comparar a saída de cada versão para `testes/pequeno_criticos.txt` com `testes/pequeno_criticos_esperado.txt` |
| Tabela 4: Tabela de medições | `node testes/medir.js alternativa` e depois `node testes/medir.js final` (linhas `carga_01000`, `carga_05000`, `carga_20000` e `carga_50000`) |
| Tabela 5: CRITICOS, trecho por trecho contra Tarjan | os mesmos dois comandos da Tabela 4 (linhas dos arquivos `_criticos`) |

O `medir.js` roda cada arquivo de `testes/cargas/` três vezes em cada versão, com limite de 5 minutos por execução. Grava cada execução em `medicoes/medicoes.csv` (colunas `arquivo;versao;execucao;tempo_ms;memoria_mb`) e imprime a mediana das três execuções. Se alguma das três não terminou no limite, a tabela mostra NAO_TERMINOU.

Os arquivos `carga_*_criticos.txt` são as cargas fornecidas com uma linha CRITICOS no fim. Eles servem para medir o CRITICOS.

## Método de medição

**Tempo:** o próprio programa mede só a execução das operações, sem a leitura do arquivo, com `clock()`, e escreve `TEMPO_MS valor` na saída de erro.

**Memória:** pico de memória residente do processo, medido pelo `/usr/bin/time -f %M` do Linux (pacote `time`) durante a execução inteira do programa. O valor vem em KB e é convertido para MB. O mesmo método vale para as duas versões.

Todas as medições foram feitas no mesmo computador: notebook ASUS Vivobook (M1502YA), processador AMD Ryzen 7 5825U (8 núcleos, 16 threads), 8 GB de RAM, Fedora Linux 45 (kernel 7.3.8).

## O que foi reaproveitado de P1 e P2

- `testes/conferir.js` e `testes/medir.js`: adaptados dos scripts de mesmo nome do Problema 2 ( do grupo do Michael do Problema 2). Ficam fora do núcleo.