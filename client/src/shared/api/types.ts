export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}
export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export const labelOf = <T extends string>(options: ReadonlyArray<SelectOption<T>> | undefined, value: T) =>
  options?.find((option) => option.value === value)?.label ?? value;
