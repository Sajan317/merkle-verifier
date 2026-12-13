export async function sha256Buffer(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const bytes = new Uint8Array(digest);
  return (
    "0x" +
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  );
}

export async function hashFile(file) {
  const buf = await file.arrayBuffer();
  return sha256Buffer(buf);
}

export async function hashText(text) {
  const encoded = new TextEncoder().encode(text);
  return sha256Buffer(encoded);
}

export async function hashPair(leftHex, rightHex) {
  const [a, b] =
    leftHex.toLowerCase() <= rightHex.toLowerCase()
      ? [leftHex.toLowerCase(), rightHex.toLowerCase()]
      : [rightHex.toLowerCase(), leftHex.toLowerCase()];

  const cleanA = a.replace(/^0x/, "");
  const cleanB = b.replace(/^0x/, "");
  const combined = new Uint8Array(64);

  for (let i = 0; i < 32; i++) {
    combined[i] = parseInt(cleanA.slice(i * 2, i * 2 + 2), 16);
    combined[i + 32] = parseInt(cleanB.slice(i * 2, i * 2 + 2), 16);
  }

  return sha256Buffer(combined.buffer);
}

export async function buildMerkleTree(leafHashes) {
  if (!leafHashes || leafHashes.length === 0) {
    return { root: null, levels: [] };
  }

  const levels = [leafHashes.map((h) => h.toLowerCase())];

  while (levels[levels.length - 1].length > 1) {
    const current = levels[levels.length - 1];
    const next = [];

    for (let i = 0; i < current.length; i += 2) {
      const left = current[i];
      const right = i + 1 < current.length ? current[i + 1] : current[i];
      next.push(await hashPair(left, right));
    }

    levels.push(next);
  }

  const root = levels[levels.length - 1][0];
  return { root, levels };
}

export function getMerkleProof(levels, leafIndex) {
  if (!levels.length || leafIndex < 0 || leafIndex >= levels[0].length) {
    return [];
  }

  const proof = [];
  let idx = leafIndex;

  for (let levelIdx = 0; levelIdx < levels.length - 1; levelIdx++) {
    const level = levels[levelIdx];
    const isRightNode = idx % 2 === 1;
    const siblingIdx = isRightNode ? idx - 1 : idx + 1;

    if (siblingIdx < level.length) {
      proof.push(level[siblingIdx]);
    } else {
      proof.push(level[idx]);
    }

    idx = Math.floor(idx / 2);
  }

  return proof;
}

export async function verifyMerkleProof(leafHash, proof, expectedRoot) {
  if (!leafHash || !expectedRoot) return false;
  let acc = leafHash.toLowerCase();

  for (const sibling of proof) {
    acc = await hashPair(acc, sibling.toLowerCase());
  }

  return acc === expectedRoot.toLowerCase();
}