export function toLink(row, req) {
  return {
    code: row.code,
    url: row.url,
    shortUrl: `${req.protocol}://${req.get('host')}/${row.code}`,
    clicks: row.clicks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}