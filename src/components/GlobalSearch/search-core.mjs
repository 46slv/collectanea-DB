// Pure search-result shaping for the global palette, kept separate from dialog state.
const normalize = (text = '') => String(text).normalize('NFKC').toLocaleLowerCase('ja').trim();

function matches(entry, query) {
  const haystack = normalize(entry.text || [entry.title, entry.summary, entry.materialTitle, ...(entry.tags || [])].join(' '));
  return normalize(query).split(/\s+/u).filter(Boolean).every((token) => haystack.includes(token));
}

export function filterSearchEntries(entries, {query = '', type = 'all', tag = 'all'} = {}) {
  return (entries || []).filter((entry) =>
    (type === 'all' || entry.kind === type) &&
    (tag === 'all' || entry.tags?.includes(tag) || entry.domain === tag) &&
    matches(entry, query)
  ).sort((a, b) => {
    const score = (entry) => normalize(entry.title) === normalize(query) ? 0 : normalize(query) && normalize(entry.title).startsWith(normalize(query)) ? 1 : entry.kind === 'tag' ? 3 : 2;
    return score(a) - score(b) || a.title.localeCompare(b.title, 'ja');
  });
}

export function tagActivationState(entry, type = 'all') {
  return {type: type === 'tag' ? 'all' : type, tag: entry.tag, query: ''};
}
