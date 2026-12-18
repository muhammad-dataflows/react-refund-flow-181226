export type PageRangeItem = number | 'ellipsis';

/**
 * Page numbers to show: always the first and last page, plus `siblings`
 * pages either side of the current one, with ellipses for the gaps.
 */
export function getPageRange(page: number, totalPages: number, siblings = 1): PageRangeItem[] {
  if (totalPages <= 0) return [];
  // first + last + current + siblings + 2 ellipses
  if (totalPages <= siblings * 2 + 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const start = Math.max(2, page - siblings);
  const end = Math.min(totalPages - 1, page + siblings);
  const range: PageRangeItem[] = [1];

  if (start > 2) range.push('ellipsis');
  for (let p = start; p <= end; p++) range.push(p);
  if (end < totalPages - 1) range.push('ellipsis');
  range.push(totalPages);

  return range;
}
