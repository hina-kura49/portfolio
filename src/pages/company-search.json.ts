// The search index of the company analyses, in both languages. Read only when someone uses the search box.
import { companySearch } from '../company'

export const GET = async () => Response.json({ ja: await companySearch('ja'), en: await companySearch('en') })
