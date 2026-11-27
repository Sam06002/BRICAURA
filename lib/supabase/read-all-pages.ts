type PageResult<Row> = {
  data: Row[] | null;
  error: { code: string } | null;
};

export async function readAllPages<Row>(
  label: string,
  readPage: (from: number, to: number) => PromiseLike<PageResult<Row>>,
): Promise<Row[]> {
  const pageSize = 500;
  const rows: Row[] = [];
  while (true) {
    const { data, error } = await readPage(rows.length, rows.length + pageSize - 1);
    if (error) {
      console.error('Database list query failed:', label, error.code);
      throw new Error(`Unable to load ${label}.`);
    }
    if (!data?.length) return rows;
    rows.push(...data);
  }
}
