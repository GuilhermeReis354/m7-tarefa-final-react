export const POSTER_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450">
      <rect width="100%" height="100%" fill="#1e293b"/>
      <text x="50%" y="50%" fill="#94a3b8" font-family="sans-serif"
            font-size="16" text-anchor="middle" dominant-baseline="middle">
        Sem cartaz
      </text>
    </svg>`
  );

export function formatarTexto(valor, fallback = '—') {
  if (typeof valor !== 'string') return fallback;
  const t = valor.trim();
  return t.length ? t : fallback;
}

export function formatarNumero(valor, opcoes = {}) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('pt-PT', { maximumFractionDigits: 1, ...opcoes });
}

export function formatarData(dataStr, fallback = '—') {
  if (!dataStr) return fallback;
  const d = new Date(dataStr);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatarBooleano(valor) {
  if (typeof valor !== 'boolean') return '—';
  return valor ? '✔ Sim' : '✖ Não';
}

export function obterUrlPoster(posterUrl) {
  if (!posterUrl || typeof posterUrl !== 'string') return POSTER_FALLBACK;
  if (posterUrl.startsWith('http')) return posterUrl;
  return `https://image.tmdb.org/t/p/w500${posterUrl}`;
}