// Makes engine loops in the background so the picture never stutters.
import { engine } from './sound.js';
onmessage = e => { const { k, eng, fault, rpm, len } = e.data, d = engine(eng, fault, rpm, len); postMessage({ k, d }, [d.buffer]); };
