// Stands in for the site's page cache: nothing is kept, and changes are only counted.
export const changes = { count: 0 };
export const unstable_cache = (read) => read;
export const revalidateTag = () => { changes.count += 1; };
