// Map the existing quiz messages to their intended room subscriptions.
export function validTopic(pin, topic) {
  if (typeof topic !== 'string') return false;
  const base = `idlive-${pin}`;
  return topic === base || topic === `${base}-a` ||
    (topic.startsWith(`${base}-p-`) && /^[a-z0-9]{6,20}$/.test(topic.slice(base.length + 3)));
}

export function destination(pin, topic, event, payload) {
  const base = `idlive-${pin}`;
  if (topic !== base) return topic;
  if (payload && payload.to) return `${base}-p-${payload.to}`;
  if (event === 'w' || (payload && ['hi', 'ans', 'bye'].includes(payload.t))) return `${base}-a`;
  return base;
}
