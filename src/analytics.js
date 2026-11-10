const DAY = 24 * 60 * 60 * 1000;
const dayKey = value => new Date(value).toISOString().slice(0, 10);
const entityId = (type, value) => `${type}:${value.id}`;

function statusCounts(values) {
  return values.reduce((counts, value) => { const key = value ?? 'unknown'; counts[key] = (counts[key] ?? 0) + 1; return counts; }, {});
}

function applyEventState(latest, event) {
  const type = event.payload?.entityType;
  const after = event.payload?.after;
  if (!after) return;
  const set = (kind, entity) => { if (entity?.id) latest.set(entityId(kind, entity), { type: kind, value: entity }); };
  if (type === 'requirement') {
    for (const story of after.stories ?? []) set('story', story);
    for (const task of after.tasks ?? []) set('task', task);
    for (const stage of after.stages ?? []) set('stage', stage);
  } else if (['story', 'task', 'stage'].includes(type)) {
    set(type, after);
    if (type === 'stage' && after.storyId && after.status === 'active') {
      const current = latest.get(entityId('story', { id: after.storyId }));
      if (current?.value.status === 'planned') current.value = { ...current.value, status: 'active' };
    }
  } else if (type === 'verification') {
    const negative = ['failed', 'not_run'].includes(after.result);
    const reactivates = after.targetType !== 'integration' || negative;
    if (negative && after.targetType === 'story') {
      const current = latest.get(entityId('story', { id: after.targetId }));
      if (current?.value.status === 'completed') current.value = { ...current.value, status: 'active', needsReassessment: true };
    }
    if (reactivates && ['task', 'stage', 'integration'].includes(after.targetType)) {
      const target = latest.get(entityId(after.targetType, { id: after.targetId }))?.value;
      const storyId = after.targetType === 'task' ? target?.storyId : after.targetType === 'stage' ? target?.storyId : target?.storyId;
      if (storyId) {
        const story = latest.get(entityId('story', { id: storyId }));
        if (story?.value.status === 'completed') story.value = { ...story.value, status: 'active', needsReassessment: true };
      }
      if (after.targetType === 'task' && target?.status === 'accepted') {
        const current = latest.get(entityId('task', { id: after.targetId }));
        if (current) current.value = { ...current.value, needsReassessment: true };
      }
    }
  } else if (type === 'attempt') {
    if (!after.taskId) return;
    const current = latest.get(entityId('task', { id: after.taskId }));
    if (!current) return;
    if (after.status === 'completed') current.value = { ...current.value, status: 'submitted' };
    else if (['failed', 'interrupted'].includes(after.status)) current.value = { ...current.value, status: 'planned' };
  } else if (type === 'integration') {
    if (!after.storyId) return;
    latest.set(entityId('integration', after), { type: 'integration', value: after });
    const current = latest.get(entityId('story', { id: after.storyId }));
    if (!current) return;
    if (after.status === 'queued') current.value = { ...current.value, status: 'ready_for_integration' };
    if (after.status === 'stale' && current.value.status === 'completed') current.value = { ...current.value, status: 'ready_for_integration' };
  }
}

export function buildFlow({ requirement, events, generatedAt = new Date().toISOString(), maxDays = 90 }) {
  const ordered = events.events.slice().sort((a, b) => a.seq - b.seq);
  const first = Date.parse(requirement.createdAt ?? ordered[0]?.occurredAt ?? generatedAt);
  const last = Date.parse(generatedAt);
  const rawStart = Number.isFinite(first) ? first : last;
  const firstDay = Date.parse(dayKey(new Date(rawStart).toISOString()));
  const lastDay = Date.parse(dayKey(new Date(last).toISOString()));
  const totalDays = Math.max(1, Math.min(maxDays, Math.floor((lastDay - firstDay) / DAY) + 1));
  const startDay = Math.max(firstDay, lastDay - (totalDays - 1) * DAY);
  const days = Array.from({ length: totalDays }, (_, index) => dayKey(new Date(startDay + index * DAY).toISOString()));
  const tracks = new Map();
  for (const event of ordered) {
    const after = event.payload?.after;
    if (!after || !event.payload?.entityType) continue;
    const type = event.payload.entityType;
    if (!['requirement', 'story', 'stage', 'task'].includes(type)) continue;
    const key = entityId(type, after);
    const at = Date.parse(event.occurredAt);
    const track = tracks.get(key) ?? { id: after.id, type, title: after.title ?? after.id,
      first: event.occurredAt, last: event.occurredAt, status: after.status ?? null, createdSeq: event.seq };
    track.last = event.occurredAt;
    track.status = after.status ?? track.status;
    track.title = after.title ?? track.title;
    tracks.set(key, track);
  }
  const timeline = [...tracks.values()].sort((a, b) => a.first.localeCompare(b.first));
  const currentById = new Map([...requirement.stories, ...requirement.tasks, ...requirement.stages].map(value => [value.id, value.status]));
  const daily = days.map(day => {
    const cutoff = Date.parse(day + 'T23:59:59.999Z');
    const visible = ordered.filter(event => Date.parse(event.occurredAt) <= cutoff);
    const latest = new Map();
    for (const event of visible) applyEventState(latest, event);
    const values = [...latest.values()];
    const tasks = values.filter(entry => entry.type === 'task').map(entry => entry.value);
    const stories = values.filter(entry => entry.type === 'story').map(entry => entry.value);
    return { day, tasks: statusCounts(tasks.map(value => value.status)), stories: statusCounts(stories.map(value => value.status)),
      remainingTasks: tasks.filter(value => !['accepted', 'cancelled'].includes(value.status)).length,
      remainingStories: stories.filter(value => !['completed', 'cancelled'].includes(value.status)).length };
  });
  const currentStories = (requirement.stories ?? []).map(value => value.status);
  const currentTasks = (requirement.tasks ?? []).map(value => value.status);
  if (daily.length) {
    daily[daily.length - 1] = {
      day: daily[daily.length - 1].day,
      tasks: statusCounts(currentTasks), stories: statusCounts(currentStories),
      remainingTasks: currentTasks.filter(status => !['accepted', 'cancelled'].includes(status)).length,
      remainingStories: currentStories.filter(status => !['completed', 'cancelled'].includes(status)).length,
    };
  }
  return { schemaVersion: 1, requirementId: requirement.id, requirementRevision: requirement.revision,
    generatedAt, days, daily, gantt: timeline.filter(track => track.type !== 'requirement').map(track => ({
      id: track.id, type: track.type, title: track.title, status: currentById.get(track.id) ?? track.status,
      start: track.first, end: track.last, days: Math.max(1, Math.floor((Date.parse(track.last) - Date.parse(track.first)) / DAY) + 1),
    })), summary: { events: ordered.length, tracks: timeline.filter(track => track.type !== 'requirement').length, days: days.length,
      latest: daily.at(-1) ?? null } };
}
