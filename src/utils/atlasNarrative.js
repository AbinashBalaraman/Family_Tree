// Build a local record summary. Never infer a missing year, event, profession or family link.
export function summarizeMember(member, relationships) {
  const name = [member.firstName, member.lastName].filter(Boolean).join(' ');
  const facts = [];
  if (member.birthYear || member.birthPlace) {
    facts.push(`Birth recorded${member.birthYear ? ' in ' + member.birthYear : ''}${member.birthPlace ? ' at ' + member.birthPlace : ''}.`);
  }
  if (member.deathYear) facts.push(`Death recorded in ${member.deathYear}.`);
  if (member.occupation) facts.push(`Recorded occupation: ${member.occupation}.`);
  if (member.bio) facts.push(member.bio);
  return {
    title: name,
    narrative: facts.join(' ') || 'No biographical details recorded yet.',
    milestones: member.timeline || [],
    directLinks: relationships.filter(link => link.from === member.id || link.to === member.id).length,
  };
}

export function groupGenerations(members) {
  const groups = new Map();
  for (const member of members) {
    const n = member.generation ?? null;
    if (!groups.has(n)) groups.set(n, []);
    groups.get(n).push(member);
  }
  return [...groups].sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity));
}
