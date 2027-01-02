/**
 * Names to offer for a new expense: the group's past titles, most used first,
 * then most recent. Pass titles newest first.
 */
export function getExpenseNameSuggestions(titles: string[], limit = 50) {
  const names = new Map<string, { name: string; count: number; order: number }>();

  titles.forEach((title, order) => {
    const name = title.trim();
    const key = name.toLocaleLowerCase();
    if (!key) return;
    const known = names.get(key);
    if (known) known.count += 1;
    else names.set(key, { name, count: 1, order });
  });

  return [...names.values()]
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .slice(0, limit)
    .map((entry) => entry.name);
}

/** The few suggestions that fit what has been typed so far. */
export function matchExpenseNames(names: string[], typed: string, limit = 4) {
  const query = typed.trim().toLocaleLowerCase();

  return names
    .filter((name) => {
      const candidate = name.toLocaleLowerCase();
      return candidate !== query && candidate.includes(query);
    })
    .slice(0, limit);
}
