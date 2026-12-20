const KEY = 'patri.following';
const MAX = 20;

export function following(strict = false) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((t) => t && t.no) : [];
  } catch (error) {
    if (strict) throw error;
    return [];
  }
}

export function isFollowing(no) {
  return following().some((t) => t.no === no);
}

function save(list) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
}

export function unfollow(no) {
  save(following(true).filter((t) => t.no !== no));
}

export function toggleFollow(train) {
  const list = following(true);
  const at = list.findIndex((t) => t.no === train.no);
  const nowFollowing = at < 0;
  if (nowFollowing) list.unshift({ no: train.no, name: train.name || train.no });
  else list.splice(at, 1);
  save(list);
  return nowFollowing;
}
