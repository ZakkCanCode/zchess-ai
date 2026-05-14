/**
 * useStockfish — wraps stockfish-18-lite as a Web Worker.
 * The engine files (stockfish.js + stockfish.wasm) are served from /public/
 * so the browser loads them as a classic worker without any Vite bundling.
 */
import { useState, useEffect, useRef, useCallback } from 'react';

function parseLine(line) {
  if (!line || typeof line !== 'string') return null;

  if (line.startsWith('bestmove')) {
    const parts = line.split(' ');
    const move = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
    return { type: 'bestmove', move };
  }

  if (line.startsWith('info') && line.includes(' pv ')) {
    const depth    = (line.match(/\bdepth (\d+)/) || [])[1];
    const cp       = (line.match(/\bscore cp (-?\d+)/) || [])[1];
    const mate     = (line.match(/\bscore mate (-?\d+)/) || [])[1];
    const pvMatch  = line.match(/ pv (.+)$/);
    const nodes    = (line.match(/\bnodes (\d+)/) || [])[1];
    const nps      = (line.match(/\bnps (\d+)/) || [])[1];
    return {
      type:      'info',
      depth:     depth ? parseInt(depth) : 0,
      scoreType: mate ? 'mate' : 'cp',
      score:     cp   ? parseInt(cp)   : 0,
      mateIn:    mate ? parseInt(mate) : null,
      pv:        pvMatch ? pvMatch[1].trim().split(' ') : [],
      nodes:     nodes ? parseInt(nodes) : 0,
      nps:       nps   ? parseInt(nps)   : 0,
    };
  }

  return null;
}

export default function useStockfish() {
  const workerRef     = useRef(null);
  const callbackRef   = useRef(null); // resolves getBestMove promise

  const [ready,      setReady]      = useState(false);
  const [engineError,setEngineError]= useState(null);
  const [evaluation, setEvaluation] = useState({
    score: 0, scoreType: 'cp', depth: 0,
    bestMove: null, pv: [], mateIn: null, nodes: 0,
  });

  useEffect(() => {
    let worker;
    try {
      // /stockfish.js is served from public/ — classic Worker (no Vite processing)
      worker = new Worker('/stockfish.js');
    } catch (e) {
      setEngineError('Could not start engine worker: ' + e.message);
      return;
    }

    worker.onmessage = (e) => {
      const raw  = typeof e.data === 'string' ? e.data : String(e.data ?? '');
      if (!raw) return;

      if (raw === 'readyok' || raw === 'uciok') {
        setReady(true);
        return;
      }

      const parsed = parseLine(raw);
      if (!parsed) return;

      if (parsed.type === 'bestmove') {
        setEvaluation(prev => ({ ...prev, bestMove: parsed.move }));
        callbackRef.current?.(parsed.move);
        callbackRef.current = null;
        return;
      }

      if (parsed.type === 'info') {
        setEvaluation(prev => ({
          ...prev,
          depth:     parsed.depth  || prev.depth,
          score:     parsed.scoreType === 'cp'   ? parsed.score  : prev.score,
          mateIn:    parsed.scoreType === 'mate'  ? parsed.mateIn : null,
          scoreType: parsed.scoreType,
          pv:        parsed.pv.length ? parsed.pv : prev.pv,
          nodes:     parsed.nodes || prev.nodes,
        }));
      }
    };

    worker.onerror = () => setEngineError('Stockfish engine error');

    worker.postMessage('uci');
    worker.postMessage('isready');
    workerRef.current = worker;

    return () => { worker.terminate(); };
  }, []);

  const send = useCallback((cmd) => workerRef.current?.postMessage(cmd), []);

  /** Continuous analysis — streams eval updates */
  const analyze = useCallback((fen, depth = 20) => {
    send('stop');
    send('setoption name UCI_LimitStrength value false');
    send(`position fen ${fen}`);
    send(`go depth ${depth}`);
  }, [send]);

  /** Single best-move lookup — returns a Promise<uciMove|null> */
  const getBestMove = useCallback((fen, { eloLimit = null, movetime = 1500 } = {}) => {
    return new Promise(resolve => {
      callbackRef.current = resolve;
      send('stop');
      if (eloLimit != null) {
        send('setoption name UCI_LimitStrength value true');
        // UCI_Elo range: 1350–3190
        const clamped = Math.max(1350, Math.min(3190, eloLimit));
        send(`setoption name UCI_Elo value ${clamped}`);
      } else {
        send('setoption name UCI_LimitStrength value false');
      }
      send(`position fen ${fen}`);
      send(`go movetime ${movetime}`);
    });
  }, [send]);

  const stop = useCallback(() => send('stop'), [send]);

  return { ready, engineError, evaluation, analyze, getBestMove, stop };
}
