// Aplanar la página cuesta casi un segundo: se hace aparte para no parar la pantalla.
import { lee } from './pagina.js';
onmessage = ({ data: { n, g, w, h } }) => { try { const r = lee(new Uint8Array(g), w, h); postMessage({ n, ...r, w, h }, [r.plana.buffer, r.limpia.buffer]); } catch (e) { postMessage({ n, error: String(e) }); } };
