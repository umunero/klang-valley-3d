// node bukitbintang/count.mjs [weak]: how many triangles the inside of KG18A has, with everything that is drawn many times, on strong or on weak devices
import '../../../tests/looks.js';
const { built } = await import('../../../tests/built.js');
for (const plain of [process.argv[2] === 'weak']) { // one kind in each run: the station keeps the leaves of the first one
  const s = built('KG18A', () => {}, null, { plain }), n = s.inner.objects.map((o) => ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : Number.isFinite(o.geometry.instanceCount) ? o.geometry.instanceCount : o.geometry.attributes.aAt?.isInstancedBufferAttribute ? o.geometry.attributes.aAt.count : 1));
  console.log(plain ? 'weak' : 'strong', n.reduce((a, c) => a + c, 0), JSON.stringify(n), 'own', JSON.stringify(s.inner.own?.map((o) => o.geometry.index.count / 3)));
}
process.exit(0);
