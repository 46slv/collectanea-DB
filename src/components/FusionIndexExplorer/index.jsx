import React, {useMemo, useState} from 'react';
import Link from '@docusaurus/Link';
import {useCatalog} from '@site/src/data/catalog';
import {display, filterFusionIndex, isGroupedMode} from './filter-core.mjs';

const MODES = {
  'node-a-z': 'nodes',
  'concept-a-z': 'concepts',
  'controls-parameters': 'controls',
  'by-task': 'tasks',
  'by-symptom': 'symptoms',
  'connection-data-types': 'dataTypes',
  glossary: 'glossary',
  'by-resolve-surface': 'resolveSurfaces',
  'by-familiar-app': 'familiarApps',
};
export function fusionIndexMode(page) {
  if (!page || page.material !== 'fusion' || page.segments?.[0] !== 'index') return null;
  return MODES[page.segments.at(-1)] || null;
}
function Meta({values = []}) {
  if (!values.length) return null;
  return <div className="cc-fusion-index-tags">{values.slice(0, 6).map((value) => <span key={value}>{display(value)}</span>)}</div>;
}
function PageRow({item}) {
  const meta = [item.nodeFamily || item.docType, ...(item.aliases || []).slice(0, 2)].filter(Boolean);
  return <li className="cc-fusion-index-row">
    <div><Link to={item.href}>{item.title}</Link><p>{item.summary}</p></div>
    <Meta values={meta} />
  </li>;
}
function FlatIndex({items}) {
  return <ul className="cc-fusion-index-list">{items.map((item) => <PageRow key={item.id} item={item} />)}</ul>;
}
function GroupIndex({items}) {
  return <div className="cc-fusion-index-groups">{items.map((group) => <details key={group.key} className="cc-fusion-index-group">
    <summary><strong>{display(group.key)}</strong><span>{group.count} 件</span></summary>
    <ul className="cc-fusion-index-list">{group.items.map((item) => <PageRow key={item.id} item={item} />)}</ul>
  </details>)}</div>;
}
function DataTypeIndex({items}) {
  return <div className="cc-fusion-index-groups">{items.map((group) => <details key={group.key} className="cc-fusion-index-group">
    <summary><strong>{display(group.key)}</strong><span>{group.count} Node</span></summary>
    <div className="cc-fusion-index-columns">
      <section><h3>出力するNode</h3>{group.producers.length ? <FlatIndex items={group.producers} /> : <p className="cc-meta">現在のReferenceにはありません。</p>}</section>
      <section><h3>入力として受けるNode</h3>{group.consumers.length ? <FlatIndex items={group.consumers} /> : <p className="cc-meta">現在のReferenceにはありません。</p>}</section>
    </div>
  </details>)}</div>;
}
export default function FusionIndexExplorer({mode}) {
  const {indexes = {}} = useCatalog();
  const [query, setQuery] = useState('');
  const source = indexes[mode] || [];
  const items = useMemo(() => filterFusionIndex(source, mode, query), [source, mode, query]);
  const grouped = isGroupedMode(mode);
  return <section className="cc-fusion-index" data-cc-fusion-index={mode}>
    <div className="cc-fusion-index-toolbar">
      <label>この索引を絞り込む<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="名前・用語・用途・Node…" /></label>
      <span className="cc-meta">{items.length} 項目</span>
    </div>
    {!items.length ? <p className="cc-empty">該当する項目がありません。</p> :
      mode === 'dataTypes' ? <DataTypeIndex items={items} /> :
      grouped ? <GroupIndex items={items} /> : <FlatIndex items={items} />}
  </section>;
}
