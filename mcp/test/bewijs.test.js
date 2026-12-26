import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakBewijs, controleerBewijs } from '../../core/bewijs.js';
import { rfc6962LeafHash, rfc6962MerkleRoot } from '../../core/crypto.js';
const flip = (h) => (parseInt(h[0], 16) ^ 1).toString(16) + h.slice(1);
test('RFC 6962: alle posities bij 1–17 bladen, gewijzigde bits en padlengte', async () => {
  for (let n = 1; n <= 17; n++) {
    const hashes = Array.from({ length: n }, (_, i) => rfc6962LeafHash(`blad ${i}`));
    const root = rfc6962MerkleRoot(hashes);
    for (let i = 0; i < n; i++) {
      const bewijs = await maakBewijs(hashes, i);
      assert.equal(await controleerBewijs(hashes[i], i, n, bewijs, root), true);
      assert.equal(await controleerBewijs(flip(hashes[i]), i, n, bewijs, root), false);
      assert.equal(await controleerBewijs(hashes[i], i, n, bewijs, flip(root)), false);
      for (let j = 0; j < bewijs.length; j++) {
        const fout = [...bewijs]; fout[j] = flip(fout[j]);
        assert.equal(await controleerBewijs(hashes[i], i, n, fout, root), false);
      }
      assert.equal(await controleerBewijs(hashes[i], i, n, [...bewijs, hashes[0]], root), false);
      if (bewijs.length) assert.equal(await controleerBewijs(hashes[i], i, n, bewijs.slice(1), root), false);
    }
  }
});
test('vaste live vector en oriëntatie van het pad', async () => {
  const hashes = ['c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3', '940bf2482feab73f89e5aae1d7b15647e77bc10a20b117df619d3b574a711013'];
  const root = '4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640';
  for (let i = 0; i < 2; i++) {
    const bewijs = await maakBewijs(hashes, i);
    assert.deepEqual(bewijs, [hashes[1-i]]);
    assert.equal(await controleerBewijs(hashes[i], i, 2, bewijs, root), true);
    assert.equal(await controleerBewijs(hashes[i], 1-i, 2, bewijs, root), false);
  }
});
test('ongeldige invoer wordt geweigerd', async () => {
  const h = rfc6962LeafHash('x');
  for (const index of [-1, 1, 0.5, NaN]) await assert.rejects(maakBewijs([h], index));
  await assert.rejects(maakBewijs([], 0));
  await assert.rejects(maakBewijs(['zz'], 0));
  for (const [i,n,p,r] of [[-1,1,[],h],[0,0,[],h],[0,1.5,[],h],[0,1,['zz'],h],[0,1,[],null],[0,1,null,h]]) {
    assert.equal(await controleerBewijs(h,i,n,p,r), false);
  }
});
