# Merkle Tree File & Data Verifier

A zero-backend browser application for verifying file and record integrity using SHA-256 hashing, binary Merkle tree construction, and O(log N) inclusion proofs. All hashing and tree computations run locally in the browser via the Web Crypto API without uploading files to any server.

## Features

- **Client-Side SHA-256 Hashing:** Hashes local files and text records directly in browser memory using `crypto.subtle.digest`.
- **Binary Merkle Tree Construction:** Builds a bottom-up Merkle tree from leaf hashes, duplicating odd trailing nodes at each level to compute a single 256-bit Merkle Root.
- **Interactive Tree Topology:** Visualizes every level from the Merkle Root down to individual leaves, highlighting the active leaf and its required sibling proof nodes.
- **O(log N) Inclusion Proofs:** Extracts the minimal sibling hash path needed to verify membership of any single record against the root.
- **Tamper Detection:** Tests a candidate or modified file against an existing proof to catch even a single-byte alteration.

## Tech Stack

- **Frontend:** React, Vite, JavaScript (ES6+)
- **Cryptography:** Browser Web Crypto API (`SHA-256`)
- **Styling:** Custom CSS with dark-mode cryptographic dashboard theme

## Getting Started

### Prerequisites
- Node.js (v18+ recommended) and npm

### Local Setup

```bash
git clone [https://github.com/Sajan317/merkle-verifier.git](https://github.com/Sajan317/merkle-verifier.git)
cd merkle-verifier
npm install
npm run dev
```

Open the local URL printed in the terminal (typically `http://localhost:5173`), click **Load Demo Data** or upload local files, and select any leaf to inspect and verify its inclusion proof.

## Project Structure

```
merkle-verifier/
├── src/
│   ├── merkle.js      # SHA-256 hashing, tree builder, proof generator & verifier
│   ├── App.jsx        # Interactive UI, tree visualizer & tamper test controls
│   ├── index.css      # Theme variables and layout styling
│   └── main.jsx       # React entry point
├── index.html
└── package.json
```

## How It Works

1. **Leaf Hashing:** Each uploaded file or text string is hashed with `SHA-256` to produce a 64-character hexadecimal leaf digest.
2. **Tree Reduction:** Adjacent digests at level k are concatenated and hashed to form level k+1 until one root hash remains.
3. **Proof Verification:** Given a leaf hash, its sibling hashes along the branch, and the expected Merkle Root, the verifier iteratively re-hashes pairs up the tree and checks whether the recomputed root matches.
