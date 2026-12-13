import { useState } from "react";
import {
  hashFile,
  hashText,
  buildMerkleTree,
  getMerkleProof,
  verifyMerkleProof,
} from "./merkle";

const shortHash = (h) => (h ? `${h.slice(0, 10)}...${h.slice(-8)}` : "");

export default function App() {
  const [items, setItems] = useState([]);
  const [tree, setTree] = useState({ root: null, levels: [] });
  const [textInput, setTextInput] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [proof, setProof] = useState([]);
  const [verifyFileHash, setVerifyFileHash] = useState("");
  const [verifyFileName, setVerifyFileName] = useState("");
  const [verifyStatus, setVerifyStatus] = useState(null);
  const [copied, setCopied] = useState(false);

  async function recompute(nextItems) {
    setItems(nextItems);
    setVerifyStatus(null);
    const leaves = nextItems.map((it) => it.hash);
    const built = await buildMerkleTree(leaves);
    setTree(built);
    const safeIdx = Math.min(selectedIdx, Math.max(0, nextItems.length - 1));
    setSelectedIdx(safeIdx);
    setProof(built.levels.length ? getMerkleProof(built.levels, safeIdx) : []);
  }

  async function handleFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const hashed = await Promise.all(
      files.map(async (f) => ({
        label: f.name,
        type: "file",
        hash: await hashFile(f),
      }))
    );
    await recompute([...items, ...hashed]);
    e.target.value = "";
  }

  async function handleAddText(e) {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    const h = await hashText(trimmed);
    setTextInput("");
    await recompute([...items, { label: trimmed, type: "record", hash: h }]);
  }

  async function loadSampleData() {
    const samples = [
      "Tx#101: Alice -> Bob (2.5 ETH)",
      "Tx#102: Bob -> Charlie (1.1 ETH)",
      "Cert#889: B.Tech CSE Degree - Sajan",
      "AuditLog#44: Kernel Syscall Check OK",
    ];
    const hashed = await Promise.all(
      samples.map(async (s) => ({
        label: s,
        type: "record",
        hash: await hashText(s),
      }))
    );
    await recompute(hashed);
  }

  function handleSelectItem(idx) {
    setSelectedIdx(idx);
    setProof(tree.levels.length ? getMerkleProof(tree.levels, idx) : []);
    setVerifyStatus(null);
  }

  async function handleVerifySelected() {
    const targetHash = verifyFileHash || items[selectedIdx]?.hash;
    if (!targetHash || !tree.root) return;
    const ok = await verifyMerkleProof(targetHash, proof, tree.root);
    setVerifyStatus({
      ok,
      testedLabel: verifyFileName || items[selectedIdx]?.label || "Item",
    });
  }

  async function handleCandidateFile(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setVerifyFileHash("");
      setVerifyFileName("");
      return;
    }
    const h = await hashFile(file);
    setVerifyFileName(file.name);
    setVerifyFileHash(h);
    setVerifyStatus(null);
  }

  function copyRoot() {
    if (!tree.root) return;
    navigator.clipboard.writeText(tree.root);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleClear() {
    setItems([]);
    setTree({ root: null, levels: [] });
    setProof([]);
    setVerifyFileHash("");
    setVerifyFileName("");
    setVerifyStatus(null);
  }

  // Reverse levels so Root renders at top and Leaves at bottom
  const reversedLevels = [...tree.levels].reverse();

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "2rem 1.5rem 4rem" }}>
      {/* Header */}
      <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "2rem", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "1.25rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: "var(--accent-cyan)", boxShadow: "0 0 10px var(--accent-cyan)" }} />
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--accent-cyan)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Zero-Backend Cryptographic Engine
            </span>
          </div>
          <h1 style={{ margin: "0.35rem 0 0", fontSize: "1.85rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Merkle Tree File & Data Verifier
          </h1>
        </div>

        <div style={{ display: "flex", gap: "0.6rem" }}>
          <button onClick={loadSampleData} style={btnSecondary}>
            ⚡ Load Demo Data
          </button>
          {items.length > 0 && (
            <button onClick={handleClear} style={{ ...btnSecondary, borderColor: "rgba(244,63,94,0.4)", color: "#fda4af" }}>
              Reset Tree
            </button>
          )}
        </div>
      </header>

      {/* Input Section */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem", marginBottom: "1.75rem" }}>
        {/* File Dropzone Card */}
        <label style={{
          display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center",
          background: "var(--bg-card)", border: "1px dashed #374151", borderRadius: 12,
          padding: "1.25rem", cursor: "pointer", transition: "border-color 0.2s"
        }}>
          <span style={{ fontSize: "1.35rem", marginBottom: "0.3rem" }}>📂</span>
          <span style={{ fontWeight: 600, fontSize: "0.95rem" }}>Select Files to Hash (SHA-256)</span>
          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>Processed 100% locally in browser memory</span>
          <input type="file" multiple onChange={handleFiles} style={{ display: "none" }} />
        </label>

        {/* Text / Record Card */}
        <form onSubmit={handleAddText} style={{
          background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 12,
          padding: "1.25rem", display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <label style={{ fontWeight: 600, fontSize: "0.95rem", marginBottom: "0.5rem" }}>
            ✍️ Add Data Record / Transaction String
          </label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="e.g. Invoice #4092 - Paid ₹15,000"
              style={{
                flex: 1, background: "#090d16", border: "1px solid #374151", borderRadius: 8,
                padding: "0.6rem 0.85rem", color: "#fff", fontSize: "0.9rem", outline: "none"
              }}
            />
            <button type="submit" style={btnPrimary}>+ Leaf</button>
          </div>
        </form>
      </section>

      {/* Merkle Root Hero Card */}
      {tree.root ? (
        <section style={{
          background: "linear-gradient(135deg, rgba(6,182,212,0.12), rgba(16,185,129,0.08))",
          border: "1px solid rgba(6,182,212,0.35)", borderRadius: 12, padding: "1.1rem 1.35rem",
          marginBottom: "1.75rem", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1rem"
        }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-cyan)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                🌳 Computed Merkle Root
              </span>
              <span style={{ fontSize: "0.75rem", background: "rgba(255,255,255,0.08)", padding: "0.15rem 0.55rem", borderRadius: 999 }}>
                {items.length} {items.length === 1 ? "Leaf" : "Leaves"} • {tree.levels.length} {tree.levels.length === 1 ? "Level" : "Levels"}
              </span>
            </div>
            <code style={{ fontSize: "0.88rem", color: "#e0f2fe", wordBreak: "break-all" }}>{tree.root}</code>
          </div>
          <button onClick={copyRoot} style={btnSecondary}>
            {copied ? "✓ Copied" : "Copy Root"}
          </button>
        </section>
      ) : (
        <div style={{ textAlign: "center", padding: "3.5rem 1rem", background: "var(--bg-card)", borderRadius: 12, border: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>🔐</div>
          <p style={{ margin: 0, fontSize: "1rem", color: "var(--text-primary)" }}>No leaves in the tree yet</p>
          <p style={{ margin: "0.35rem 0 1rem", fontSize: "0.85rem" }}>Upload files, add a text record, or click <strong>Load Demo Data</strong> above to visualize the Merkle tree.</p>
        </div>
      )}

      {/* Visual Merkle Tree Pyramid */}
      {reversedLevels.length > 0 && (
        <section style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 12, padding: "1.25rem", marginBottom: "1.75rem", overflowX: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}>Live Merkle Tree Topology</h2>
            <div style={{ display: "flex", gap: "1rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
              <span><span style={{ color: "var(--accent-cyan)" }}>■</span> Selected Leaf</span>
              <span><span style={{ color: "var(--accent-amber)" }}>■</span> Sibling Proof Node</span>
              <span><span style={{ color: "var(--accent-emerald)" }}>■</span> Merkle Root</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", alignItems: "center", minWidth: 500 }}>
            {reversedLevels.map((level, revIdx) => {
              const actualLevelIdx = tree.levels.length - 1 - revIdx;
              const isRootLevel = actualLevelIdx === tree.levels.length - 1;
              const isLeafLevel = actualLevelIdx === 0;

              return (
                <div key={revIdx} style={{ display: "flex", gap: "0.65rem", justifyContent: "center", flexWrap: "wrap" }}>
                  {level.map((nodeHash, nodeIdx) => {
                    const isSelectedLeaf = isLeafLevel && nodeIdx === selectedIdx;
                    const isProofSibling = proof.includes(nodeHash) && !isSelectedLeaf;

                    let borderColor = "#374151";
                    let bg = "#0f172a";
                    if (isRootLevel) {
                      borderColor = "var(--accent-emerald)";
                      bg = "rgba(16, 185, 129, 0.12)";
                    } else if (isSelectedLeaf) {
                      borderColor = "var(--accent-cyan)";
                      bg = "rgba(6, 182, 212, 0.15)";
                    } else if (isProofSibling) {
                      borderColor = "var(--accent-amber)";
                      bg = "rgba(245, 158, 11, 0.12)";
                    }

                    return (
                      <div
                        key={nodeIdx}
                        onClick={() => isLeafLevel && handleSelectItem(nodeIdx)}
                        title={nodeHash}
                        style={{
                          padding: "0.45rem 0.7rem",
                          borderRadius: 8,
                          border: `1px solid ${borderColor}`,
                          background: bg,
                          fontSize: "0.74rem",
                          cursor: isLeafLevel ? "pointer" : "default",
                          transition: "transform 0.15s"
                        }}
                      >
                        <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginBottom: "0.15rem" }}>
                          {isRootLevel ? "ROOT" : isLeafLevel ? `LEAF #${nodeIdx}` : `L${actualLevelIdx} • N${nodeIdx}`}
                        </div>
                        <code style={{ color: "#f3f4f6" }}>{shortHash(nodeHash)}</code>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Split: Leaves List & Inclusion Proof Verifier */}
      {items.length > 0 && (
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "1.25rem" }}>
          {/* Leaves */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 12, padding: "1.25rem" }}>
            <h2 style={{ margin: "0 0 0.85rem", fontSize: "1.05rem" }}>1. Select Leaf to Generate Proof</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {items.map((item, idx) => {
                const active = idx === selectedIdx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectItem(idx)}
                    style={{
                      textAlign: "left",
                      padding: "0.75rem 0.9rem",
                      borderRadius: 10,
                      border: `1px solid ${active ? "var(--accent-cyan)" : "var(--border-subtle)"}`,
                      background: active ? "rgba(6,182,212,0.1)" : "#0d1320",
                      color: "var(--text-primary)",
                      cursor: "pointer"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                      <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        #{idx} {item.type === "file" ? "📄" : "📝"} {item.label}
                      </span>
                      {active && <span style={{ fontSize: "0.7rem", color: "var(--accent-cyan)", fontWeight: 700 }}>ACTIVE</span>}
                    </div>
                    <code style={{ fontSize: "0.73rem", color: "var(--text-muted)", wordBreak: "break-all" }}>
                      {item.hash}
                    </code>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Proof & Tamper Check */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: 12, padding: "1.25rem" }}>
            <h2 style={{ margin: "0 0 0.35rem", fontSize: "1.05rem" }}>2. Inclusion Proof & Tamper Test</h2>
            <p style={{ margin: "0 0 0.85rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
              Requires only <strong style={{ color: "#fff" }}>{proof.length}</strong> sibling {proof.length === 1 ? "hash" : "hashes"} (O(log N)) to prove Leaf #{selectedIdx} belongs to the Root.
            </p>

            <div style={{ background: "#090d16", border: "1px solid var(--border-subtle)", padding: "0.75rem", borderRadius: 8, fontSize: "0.74rem", marginBottom: "1rem" }}>
              {proof.length ? (
                proof.map((p, i) => (
                  <div key={i} style={{ marginBottom: i < proof.length - 1 ? "0.45rem" : 0, wordBreak: "break-all" }}>
                    <span style={{ color: "var(--accent-amber)", fontWeight: 600 }}>Step {i + 1}: </span>
                    <code style={{ color: "#d1d5db" }}>{p}</code>
                  </div>
                ))
              ) : (
                <span style={{ color: "var(--text-muted)" }}>Single-leaf tree: Leaf hash equals the Merkle Root directly.</span>
              )}
            </div>

            <div style={{ background: "#0d1320", border: "1px solid var(--border-subtle)", borderRadius: 8, padding: "0.85rem", marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                🧪 Tamper Simulation (Optional)
              </label>
              <span style={{ display: "block", fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "0.5rem" }}>
                Upload a modified copy of Leaf #{selectedIdx} to test if the proof catches a 1-byte change:
              </span>
              <input type="file" onChange={handleCandidateFile} style={{ fontSize: "0.8rem", color: "var(--text-muted)" }} />
              {verifyFileName && (
                <div style={{ fontSize: "0.76rem", color: "var(--accent-amber)", marginTop: "0.4rem" }}>
                  Candidate file loaded: <strong>{verifyFileName}</strong>
                </div>
              )}
            </div>

            <button onClick={handleVerifySelected} style={{ ...btnPrimary, width: "100%", padding: "0.7rem" }}>
              Verify Cryptographic Proof
            </button>

            {verifyStatus && (
              <div style={{
                marginTop: "0.95rem",
                padding: "0.85rem",
                borderRadius: 10,
                border: `1px solid ${verifyStatus.ok ? "rgba(16,185,129,0.5)" : "rgba(244,63,94,0.5)"}`,
                background: verifyStatus.ok ? "rgba(16,185,129,0.12)" : "rgba(244,63,94,0.12)",
                color: verifyStatus.ok ? "#6ee7b7" : "#fda4af",
                fontSize: "0.88rem",
                fontWeight: 600
              }}>
                {verifyStatus.ok
                  ? `✅ VERIFIED — "${verifyStatus.testedLabel}" mathematically reconstructs the Merkle Root.`
                  : `❌ TAMPER DETECTED — "${verifyStatus.testedLabel}" failed verification against the Merkle Root.`}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

const btnPrimary = {
  background: "linear-gradient(135deg, #06b6d4, #0284c7)",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  padding: "0.55rem 1rem",
  fontWeight: 600,
  fontSize: "0.88rem",
  cursor: "pointer"
};

const btnSecondary = {
  background: "#1f2937",
  color: "#f3f4f6",
  border: "1px solid #374151",
  borderRadius: 8,
  padding: "0.5rem 0.9rem",
  fontWeight: 500,
  fontSize: "0.84rem",
  cursor: "pointer"
};