/** Imagem com o resultado da prova, para o aluno postar. É desenhada no navegador dele. */
export interface DadosDoCartao {
  prova: string;
  acertos: number;
  total: number;
  tempo: string;
  /** Só para quem atingiu o mínimo; quem não atingiu não vê essa frase na imagem. */
  passou: boolean;
  cor: string;
}

const LARGURA = 1080;
const ALTURA = 1350;
const MARGEM = 90;
const PARADAS = 20;
const FONTE = '"DM Sans", sans-serif';

/** Tira o que só interessa a quem fez: "ENEM 2026, prova azul, 1º dia (inglês)" vira "ENEM 2026, 1º dia". */
export function nomeCurto(prova: string): string {
  return prova.split(',').map((p) => p.trim()).filter((p) => !p.startsWith('prova ')).join(', ').replace(/ \((inglês|espanhol)\)/, '');
}

export async function desenharCartao(d: DadosDoCartao): Promise<Blob> {
  const tela = document.createElement('canvas');
  tela.width = LARGURA;
  tela.height = ALTURA;
  const c = tela.getContext('2d')!;
  // Sem a fonte ou a logo, a imagem sai do mesmo jeito
  const [logo] = await Promise.all([
    carregarLogo().catch(() => null),
    document.fonts.load(`700 100px ${FONTE}`).catch(() => null),
    document.fonts.load(`500 40px ${FONTE}`).catch(() => null)
  ]);

  c.fillStyle = d.cor;
  c.fillRect(0, 0, LARGURA, ALTURA);
  c.fillStyle = '#fff';
  c.textBaseline = 'alphabetic';

  escrever(c, d.prova, 700, 68, 170, LARGURA - 2 * MARGEM);
  escrever(c, String(d.acertos), 700, 400, 610);
  escrever(c, `de ${d.total} questões, em ${d.tempo}`, 500, 54, 710, LARGURA - 2 * MARGEM);
  if (d.passou) escrever(c, 'Eu passaria!', 700, 54, 800);

  caminho(c, d.acertos / d.total, d.cor);

  if (logo) {
    c.beginPath();
    c.arc(MARGEM + 62, 1212, 74, 0, Math.PI * 2);
    c.fill();
    c.drawImage(logo, MARGEM + 6, 1156, 112, 111);
  }
  escrever(c, 'Faça a sua em', 500, 38, 1197, undefined, MARGEM + 170);
  escrever(c, 'studyhub.com.br', 700, 52, 1254, undefined, MARGEM + 170);

  return new Promise((ok, erro) => tela.toBlob((b) => (b ? ok(b) : erro(new Error('Imagem vazia'))), 'image/png'));
}

/** O caminho das trilhas: as paradas cheias mostram a parte da prova que o aluno acertou. */
function caminho(c: CanvasRenderingContext2D, parte: number, cor: string): void {
  const fim = LARGURA - MARGEM - 10;
  const inicio = MARGEM + 12;
  const y = (x: number) => 975 - 46 * Math.sin(((x - inicio) / (fim - inicio)) * Math.PI * 3.4);
  const linha = (ate: number, opacidade: number) => {
    c.beginPath();
    for (let x = inicio; x <= ate; x += 4) c.lineTo(x, y(x));
    c.strokeStyle = `rgba(255, 255, 255, ${opacidade})`;
    c.lineWidth = 7;
    c.stroke();
  };
  linha(fim, 0.35);
  linha(inicio + (fim - inicio) * parte, 1);

  for (let i = 0; i < PARADAS; i++) {
    const x = inicio + ((fim - inicio) * i) / (PARADAS - 1);
    const cheia = (i + 1) / PARADAS <= parte + 0.001;
    c.beginPath();
    c.arc(x, y(x), 12, 0, Math.PI * 2);
    c.fillStyle = cheia ? '#fff' : cor;
    c.fill();
    c.strokeStyle = cheia ? '#fff' : `color-mix(in srgb, #fff 55%, ${cor})`;
    c.lineWidth = 5;
    c.stroke();
  }

  c.fillStyle = '#fff';
  c.fillRect(fim - 3, y(fim) - 112, 6, 100);
  c.beginPath();
  c.moveTo(fim - 3, y(fim) - 114);
  c.lineTo(fim - 62, y(fim) - 89);
  c.lineTo(fim - 3, y(fim) - 64);
  c.fill();
}

function escrever(c: CanvasRenderingContext2D, texto: string, peso: number, tamanho: number, y: number, limite = Infinity, x = MARGEM): void {
  c.fillStyle = '#fff';
  do c.font = `${peso} ${tamanho}px ${FONTE}`;
  while (c.measureText(texto).width > limite && --tamanho > 24);
  // O número grande tem um espaço à esquerda; sem isto, ele parece desalinhado
  c.fillText(texto, x - Math.max(0, -c.measureText(texto).actualBoundingBoxLeft), y);
}

function carregarLogo(): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = erro;
    img.src = '/studyhub.png';
  });
}
