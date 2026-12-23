// Source models -> web models. Usage: node scripts/optimize-models.mjs [bust|pair|board ...]
//
// - Triangles are removed only where the change is far below one screen pixel
//   (`error` is a fraction of the mesh's own size).
// - Normals use 8 bits (within 0.3 degrees of the source), except on the king and queen,
//   whose large polished curves are lit with highlights. The bust's normals carry detail
//   from the full sculpture: never recompute them.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, meshopt, prune, resample, simplifyPrimitive, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const JOBS = {
  bust: { from: 'models-src/bust_benard_full.glb', to: 'public/models/head.glb' },
  pair: { from: 'models-src/king-queen_raw.glb', to: 'public/models/king-queen.glb', error: () => 0.00012, textures: { '': 2048 }, fineNormals: true },
  board: {
    from: 'models-src/chess_raw.glb', to: 'public/models/chess.glb',
    // Each piece is about a seventh of the board's height on screen; the lettering is a mesh as wide as the board.
    error: (name) => (name === 'Board_Labels' ? 0.00012 : name.startsWith('Board') ? 0 : 0.0012),
    textures: { 'Image_0': 1024, '': 2048 }, // Image_0 is used by the knight's head alone
  },
};

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const wanted = process.argv.slice(2);
for (const [name, job] of Object.entries(JOBS)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const doc = await io.read(job.from);
  const tris = () => doc.getRoot().listNodes().reduce((n, node) => n + (node.getMesh()?.listPrimitives() || [])
    .reduce((m, p) => m + p.getIndices().getCount() / 3, 0), 0);
  const before = tris();
  await doc.transform(dedup(), weld());
  if (job.error) {
    for (const mesh of doc.getRoot().listMeshes()) {
      const error = job.error(mesh.getName());
      if (error) for (const prim of mesh.listPrimitives()) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0, error });
    }
  }
  await doc.transform(flatten(), join(), resample(), prune());
  for (const [pattern, size] of Object.entries(job.textures || {})) {
    const rest = Object.keys(job.textures).filter(Boolean);
    const match = pattern ? new RegExp(pattern) : new RegExp(`^(?!${rest.join('|') || '$'})`);
    await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 86, pattern: match }));
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, ...(job.fineNormals ? { level: 'medium', quantizeNormal: 10 } : { level: 'high' }) }));
  await io.write(job.to, doc);
  console.log(`${name}: ${Math.round(before)} -> ${Math.round(tris())} triangles`,
    doc.getRoot().listTextures().map((t) => `${t.getName()} ${t.getSize()} ${(t.getImage().byteLength / 1024) | 0}KB`).join(', '));
}
