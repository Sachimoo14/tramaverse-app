"""Extend Frappe's sitemap with published CMS pages and native LMS records."""
from urllib.parse import quote
import frappe
from frappe.utils import get_url, getdate

no_cache = 1
sitemap = 0
base_template_path = "www/sitemap.xml"


def get_context(context):
	from frappe.www.sitemap import get_context as native_context
	from lms.lms.cms import get_page, PAGES
	links = native_context(context)['links']
	for page in ('home','courses','roadmap','blog'):
		data = get_page(page)
		if not data.get('seo',{}).get('noindex'):
			links.append({'loc':get_url(PAGES[page][1]),'lastmod':str(getdate())})
	for doctype,prefix in (('LMS Course','/lms/courses/'),('LMS News Event','/lms/news-events/')):
		filters = {'published':1}
		if doctype=='LMS News Event':
			filters['published_on'] = ['<=', getdate()]
		for row in frappe.get_all(doctype, filters, ['name','modified']):
			links.append({'loc':get_url(prefix+quote(row.name,safe='')),'lastmod':str(getdate(row.modified))})
	return {'links':list({row['loc']:row for row in links}.values())}
