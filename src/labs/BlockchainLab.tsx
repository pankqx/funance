import { useEffect, useRef, useState } from 'react';
import { sha256Hex } from '../lib/crypto';
import { Slider } from '../components/ui';
import { awardBadge } from '../lib/store';
import LabShell from './LabShell';

interface Blk { data: string; nonce: number }

const GENESIS_PREV = '0'.repeat(64);

export default function BlockchainLab() {
  const [difficulty, setDifficulty] = useState(3);
  const [blocks, setBlocks] = useState<Blk[]>([
    { data: 'Genesis: Ticklore mints 50 TLC to Asha', nonce: 0 },
    { data: 'Asha pays Kabir 10 TLC', nonce: 0 },
    { data: 'Kabir pays Riya 4 TLC', nonce: 0 },
    { data: 'Riya pays Dev 1 TLC', nonce: 0 },
  ]);
  const [hashes, setHashes] = useState<string[]>([]);
  const [mining, setMining] = useState<number | null>(null);
  const stop = useRef(false);
  const target = '0'.repeat(difficulty);

  // Recompute the chain: each block's hash covers its index, data, nonce and the previous hash.
  useEffect(() => {
    let alive = true;
    (async () => {
      const hs: string[] = [];
      for (let i = 0; i < blocks.length; i++) {
        const prev = i === 0 ? GENESIS_PREV : hs[i - 1];
        hs.push(await sha256Hex(`${i}|${blocks[i].data}|${blocks[i].nonce}|${prev}`));
      }
      if (alive) setHashes(hs);
    })();
    return () => { alive = false; };
  }, [blocks]);

  useEffect(() => () => { stop.current = true; }, []);

  const mine = async (i: number) => {
    setMining(i);
    stop.current = false;
    const prev = i === 0 ? GENESIS_PREV : hashes[i - 1];
    let n = 0;
    while (!stop.current && n < 5_000_000) {
      const h = await sha256Hex(`${i}|${blocks[i].data}|${n}|${prev}`);
      if (h.startsWith(target)) {
        setBlocks((b) => b.map((x, j) => (j === i ? { ...x, nonce: n } : x)));
        awardBadge('miner');
        break;
      }
      n++;
      if (n % 300 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    setMining(null);
  };

  const validUpTo = (() => {
    for (let i = 0; i < hashes.length; i++) if (!hashes[i]?.startsWith(target)) return i;
    return hashes.length;
  })();

  return (
    <LabShell title="Blockchain Lab" intro="A four-block chain using real SHA-256 hashing. Mine each block so its hash starts with enough zeros. Then edit an old transaction and watch every block after it break. That is why blockchains are hard to tamper with.">
      <div className="card">
        <Slider label="Difficulty (leading zeros)" value={difficulty} min={1} max={4} onChange={setDifficulty} hint="4 zeros can take tens of thousands of tries in a browser" />
        <p className="muted" style={{ margin: 0 }}>{validUpTo === blocks.length ? '✓ The whole chain is valid.' : `Chain breaks at block ${validUpTo}. Every block from there on must be re-mined.`}</p>
      </div>
      <div className="cards" style={{ marginTop: 16 }}>
        {blocks.map((b, i) => {
          const mined = !!hashes[i]?.startsWith(target);
          const valid = i < validUpTo;
          return (
            <div key={i} className="card" style={{ borderColor: valid ? 'var(--up)' : 'var(--down)' }}>
              <div className="row-between"><strong>Block {i}</strong><span className={valid ? 'tag-up' : 'tag-down'}>{valid ? 'valid' : mined ? 'mined, but an earlier block is broken' : 'not mined'}</span></div>
              <label className="field" style={{ marginTop: 8 }}>
                <span>Data</span>
                <input type="text" value={b.data} maxLength={80} disabled={mining !== null} onChange={(e) => setBlocks((bs) => bs.map((x, j) => (j === i ? { ...x, data: e.target.value } : x)))} />
              </label>
              <p className="muted mono" style={{ fontSize: '0.75rem', margin: '8px 0 2px' }}>Prev: {(i === 0 ? GENESIS_PREV : hashes[i - 1] ?? '').slice(0, 24)}…</p>
              <p className="mono" style={{ fontSize: '0.75rem', margin: 0, wordBreak: 'break-all' }}>Hash: {hashes[i] ?? '…'}</p>
              <p className="muted" style={{ fontSize: '0.8rem' }}>Nonce: {b.nonce}</p>
              <div className="row">
                <button className="btn primary" type="button" disabled={mining !== null} onClick={() => mine(i)}>{mining === i ? 'Mining…' : 'Mine'}</button>
                {mining === i && <button className="btn ghost" type="button" onClick={() => { stop.current = true; }}>Stop</button>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>What just happened</h3>
        <ul>
          <li>Each block's hash includes the previous block's hash, so blocks are chained.</li>
          <li>Editing block 1 changes its hash; block 2 now points to a hash that no longer exists, so block 2 becomes invalid too, and so on.</li>
          <li>To rewrite history on Bitcoin you would have to re-mine the edited block and every block after it faster than the whole honest network. That is what makes the ledger tamper-resistant.</li>
        </ul>
      </div>
    </LabShell>
  );
}
