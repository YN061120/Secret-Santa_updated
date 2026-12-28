type Pair = [string, string];
// Returns the givers who cannot be matched (empty list = everyone can).
export function unmatched(ids: string[], blocks: Pair[], done: Pair[]) {
  const blocked = new Set(blocks.flatMap(([a, b]) => [a + b, b + a]));
  const givers = ids.filter((i) => !done.some(([g]) => g === i));
  const free = ids.filter((i) => !done.some(([, r]) => r === i));
  const owner = new Map<string, string>();
  const place = (g: string, seen: Set<string>): boolean => {
    const can = free.filter((r) => r !== g && !blocked.has(g + r) && !seen.has(r));
    const open = can.find((r) => !owner.has(r)); // take an unused name first (much faster)
    if (open) { owner.set(open, g); return true; }
    return can.some((r) => {
      if (seen.has(r)) return false;
      seen.add(r);
      if (!place(owner.get(r)!, seen)) return false;
      owner.set(r, g);
      return true;
    });
  };
  return givers.filter((g) => !place(g, new Set()));
}
