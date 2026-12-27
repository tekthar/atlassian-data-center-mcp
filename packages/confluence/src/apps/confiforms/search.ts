import { findMacroPages, type PageSearch } from '../macro-pages.js';

/* Pages are found by Confluence's own search, as the caller, by the `confiform` macro that defines a form. */

/** The pages and blog posts the caller may see that define a form, found by Confluence's search. */
export const findPages = (search: PageSearch, pageSize: number) => findMacroPages('confiform', search, pageSize);
