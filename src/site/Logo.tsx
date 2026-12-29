/**
 * El logo de Marcos, redibujado en vectorial a partir del original de 2024.
 * El completo está en public/images/logo.svg; aquí, la versión reducida: a menos de 100 px
 * las letras del anillo no se leen, así que son dos arcos.
 */
const MB = "M46.4 119V80.9H67.9L72.6 94.8Q73 96 73.5 97.5Q73.9 99.1 74.3 100.6Q74.8 102.1 75 103.2H75.4Q75.7 102.2 76.1 100.7Q76.5 99.3 77 97.7Q77.5 96.1 77.9 94.8L82.6 80.9H103.5V119H89.8V102.4Q89.8 101 89.8 99.3Q89.8 97.7 89.9 96.1Q89.9 94.5 89.9 93.3H89.5Q89.1 94.6 88.6 96.3Q88.1 98 87.5 99.6Q87 101.2 86.6 102.4L80.6 119H68.4L62.5 102.4Q61.9 100.6 61.3 98.9Q60.7 97.1 60.2 95.7Q59.8 94.2 59.5 93.3H59.1Q59.1 94.2 59.2 95.7Q59.2 97.1 59.2 98.9Q59.3 100.6 59.3 102.4V119ZM108.5 119V80.9H141.4Q144.5 80.9 147.1 82.1Q149.7 83.3 151.2 85.4Q152.7 87.5 152.7 90.3Q152.7 93 151.8 94.8Q150.8 96.6 149.3 97.6Q147.7 98.6 145.8 99.1V99.3Q148 99.8 149.7 100.9Q151.5 101.9 152.5 103.9Q153.6 105.8 153.6 108.9Q153.6 111.9 152 114.2Q150.4 116.5 147.7 117.7Q145 119 141.7 119ZM122.1 110.1H136.2Q137.7 110.1 138.7 109.3Q139.6 108.4 139.6 106.6Q139.6 105.8 139.2 105.1Q138.7 104.4 138 104Q137.2 103.6 136.2 103.6H122.1ZM122.1 95.7H135.3Q136.4 95.7 137.1 95.3Q137.9 94.9 138.3 94.1Q138.7 93.4 138.7 92.2Q138.7 91 137.7 90.1Q136.7 89.3 135.3 89.3H122.1Z";

export const markSvg = `<circle cx="100" cy="100" r="95" fill="#fff" stroke="#171437" stroke-width="10"/><g class="m-ring" fill="none" stroke-width="11" stroke-linecap="round"><path stroke="#2b59ff" d="M19.4 108.5A81 81 0 0 1 156.3 41.7"/><path stroke="#ff4d3d" d="M177.0 75.0A81 81 0 0 1 57.1 168.7"/></g><circle cx="100" cy="100" r="67" fill="#171437"/><path fill="#fff" d="${MB}"/>`;

/** Para la pestaña del navegador: solo el disco. */
export const tinySvg = `<circle cx="100" cy="100" r="98" fill="#171437"/><path fill="#fff" transform="translate(-45 -45) scale(1.45)" d="${MB}"/>`;

export const LogoMark = (props: { x?: number; y?: number; width?: number; height?: number }) =>
  <svg {...props} className="logo-mark" viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markSvg }} />;

/** Logo completo. El anillo va aparte para poder girarlo. */
export const LogoBadge = () => (
  <svg className="logo-badge" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="97" fill="#fff" stroke="#171437" strokeWidth="5" />
    <g className="b-ring"><use href="/images/logo.svg#ring" /></g>
    <use href="/images/logo.svg#core" />
  </svg>
);
