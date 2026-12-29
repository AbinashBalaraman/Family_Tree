// All validation and normalization happens before touching React state or storage.
export const TREE_KEY = 'familyAtlas_snapshot_v3';
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const string = x => typeof x === 'string' && x.trim().length > 0;
const fail = m => { throw new Error(m); };
const scalar = x => x == null || typeof x === 'string' || typeof x === 'number';

export function readBackup(raw, factoryMembers = []) {
  const tree = JSON.parse(raw);
  if (!record(tree) || (tree.version !== undefined && tree.version !== '2.0')) fail('Not a supported Atlas backup.');
  if (!Array.isArray(tree.members) || !tree.members.length || !Array.isArray(tree.relationships))
    fail('A backup must have at least one member and a relationships array (which can be empty).');
  const ids = new Set(), allIds = new Set(tree.members.map(m => m?.id));
  const members = tree.members.map(member => {
    if (!record(member) || !string(member.id) || !(string(member.firstName) || string(member.lastName)))
      fail('Each member needs an ID and a name.');
    if (['firstName','lastName','maidenName','gender','birthPlace','occupation','avatar','branch','bio'].some(k => member[k] != null && typeof member[k] !== 'string') ||
        !scalar(member.birthYear) || !scalar(member.deathYear) || (member.generation != null && (!Number.isInteger(member.generation) || member.generation < 0 || member.generation > 7)) ||
        (member.vitalStats != null && (!record(member.vitalStats) || !Object.values(member.vitalStats).every(scalar))) ||
        (member.timeline != null && (!Array.isArray(member.timeline) || member.timeline.some(t => !record(t) || !['year','title','description','type'].every(k => scalar(t[k]))))))
      fail('A member has invalid profile fields.');
    let id = member.id;
    if (ids.has(id)) {
      // One stock v2 sample pair shared an ID. Preserve both records, rather than silently
      // deleting either. Keep existing links pointing to the original (first) record.
      const stock = factoryMembers.filter(m => m.id === id);
      const found = tree.members.filter(m => m.id === id);
      if (stock.length !== 2 || found.length !== 2 || stock.some((m,i) => JSON.stringify(m) !== JSON.stringify(found[i])))
        fail('A member ID appears more than once. No records were changed.');
      id += '-legacy-copy';
      if (allIds.has(id) || ids.has(id)) fail('Cannot disambiguate duplicate member IDs.');
    }
    ids.add(id);
    return id === member.id ? member : {...member, id};
  });
  const edgeIds = new Set();
  for (const r of tree.relationships) {
    if (!record(r) || !string(r.id) || edgeIds.has(r.id) || !ids.has(r.from) || !ids.has(r.to) || r.from === r.to ||
        !['parent-child','parent','marriage','partner','sibling'].includes(r.type))
      fail('A relationship is invalid, duplicated, or refers to a missing member.');
    edgeIds.add(r.id);
  }
  const focusMemberId = ids.has(tree.focusMemberId) ? tree.focusMemberId : (members.find(m => m.branch === 'root') || members[0]).id;
  return {version:'2.0', members, relationships:tree.relationships, focusMemberId};
}

export function loadAtlas(storage, defaults) {
  const parse = obj => readBackup(JSON.stringify(obj), defaults.members);
  const initial = () => parse(defaults);
  try {
    const saved = storage.getItem(TREE_KEY);
    if (saved !== null) return {tree:readBackup(saved, defaults.members)};
    const members = storage.getItem('familyAtlas_members_v2'), links = storage.getItem('familyAtlas_relationships_v2');
    if (members === null && links === null) return {tree:initial()};
    if (members === null || links === null) fail('Incomplete v2 storage.');
    return {tree:parse({members:JSON.parse(members), relationships:JSON.parse(links), focusMemberId:defaults.focusMemberId})};
  } catch {
    return {tree:initial(), problem:'Saved data could not be read. The sample is shown; your stored bytes have not been overwritten. Import a valid backup or reset to resume saving.'};
  }
}
