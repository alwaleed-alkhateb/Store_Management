import { ListMeta } from './query';

/** Return this from a controller to get { status, data: rows, meta } in the response. */
export class Paginated<T = any> {
  constructor(
    public readonly rows: T[],
    public readonly meta: ListMeta,
  ) {}
}
