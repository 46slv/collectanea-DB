// Pure filtering for generated Fusion indexes, kept separate from row rendering.
const labels = {
  image: '2D Image', mask: 'Mask', shape: 'Shape', 'particle-set': 'Particle set',
  'classic-3d-scene': 'Classic 3D scene', 'usd-scene': 'USD scene', 'deep-image': 'Deep image',
  fusion: 'Fusion', edit: 'Edit', color: 'Color', fairlight: 'Fairlight', media: 'Media', deliver: 'Deliver',
  'after-effects': 'After Effects', photoshop: 'Photoshop', 'premiere-pro': 'Premiere Pro', nuke: 'Nuke',
  composite: '合成する', position: '位置を動かす', resize: '解像度を変える', animate: 'アニメーションを付ける',
  automate: '自動化する', 'link-values': '値を連動する', reuse: '再利用する', track: 'トラッキングする',
  particles: 'パーティクルを扱う', debug: '診断する', performance: '軽くする / 高速化する',
  'color-correct': '色を補正する', key: 'キーイングする', text: 'テキストを作る', template: 'テンプレート化する',
};
const normalize = (text = '') => String(text).normalize('NFKC').toLocaleLowerCase('ja').trim();
export const display = (key = '') => labels[key] || String(key).replace(/[-_]+/g, ' ');
const rowMatches = (row, query) => normalize(JSON.stringify(row)).includes(query);
const groupMatches = (group, query) => normalize([group.key, display(group.key)].join(' ')).includes(query);

function filterGroup(group, query) {
  if (groupMatches(group, query)) return group;
  const items = group.items.filter((item) => rowMatches(item, query));
  return items.length ? {...group, items, count: items.length} : null;
}

function filterDataTypeGroup(group, query) {
  if (groupMatches(group, query)) return group;
  // The type is searchable through its group heading. Do not make a node's
  // other input/output types match every group in which that node appears.
  const matchesNode = ({inputs, outputs, ...node}) => rowMatches(node, query);
  const producers = group.producers.filter(matchesNode);
  const consumers = group.consumers.filter(matchesNode);
  if (!producers.length && !consumers.length) return null;
  const count = new Set([...producers, ...consumers].map((row) => row.id ?? row.href ?? row.title)).size;
  return {...group, producers, consumers, count};
}

export const isGroupedMode = (mode) => !['nodes', 'concepts', 'glossary'].includes(mode);

export function filterFusionIndex(source, mode, query) {
  const normalized = normalize(query);
  if (!normalized) return source;
  if (mode === 'dataTypes') {
    return source.flatMap((group) => {
      const filtered = filterDataTypeGroup(group, normalized);
      return filtered ? [filtered] : [];
    });
  }
  if (isGroupedMode(mode)) {
    return source.flatMap((group) => {
      const filtered = filterGroup(group, normalized);
      return filtered ? [filtered] : [];
    });
  }
  return source.filter((item) => rowMatches(item, normalized));
}
