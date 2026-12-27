import pathlib
root=pathlib.Path('/home/claude/kovai-realty')
head=open('/tmp/head.html').read()
pages={
 'index':('Kovai Home Connect — Houses, Plots, Land & Commercial Property in Coimbatore','Buy, sell and rent houses, villas, apartments, DTCP / RERA plots, land and commercial property in Coimbatore (Kovai), direct from owners. Prices per cent, water source and approvals shown up front.'),
 'search':('Property in Coimbatore — Kovai Home Connect','Search property for sale and rent in Coimbatore with filters for budget, cents, DTCP / RERA, water source and locality.'),
 'property':('Property details — Kovai Home Connect','Property details in Coimbatore.'),
 'post':('Post Property Free — Kovai Home Connect','Post your Coimbatore property for sale or rent free.'),
 'localities':('Coimbatore Locality Guide — Kovai Home Connect','Indicative prices, ratings and connectivity for Coimbatore localities.'),
 'premium':('Premium Plans — Kovai Home Connect','Free and Premium plans for posting property on Kovai Home Connect.'),
 'login':('Sign in — Kovai Home Connect','Sign in to post and manage property on Kovai Home Connect.'),
 'dashboard':('My dashboard — Kovai Home Connect','Your listings and enquiries.'),
 'admin':('Admin — Kovai Home Connect','Admin.'),
 'agent':('Agent — Kovai Home Connect','Property agent in Coimbatore on Kovai Home Connect.'),
 'tools':('EMI, Area Converter, Registration Cost — Kovai Home Connect','EMI calculator, cents to sq.ft converter and Tamil Nadu registration cost estimate.'),
}
for p,(ti,de) in pages.items():
    body=(root/'_src'/f'{p}.body.html').read_text()
    (root/f'{p}.html').write_text(head.replace('__TITLE__',ti).replace('__DESC__',de)+body+'<footer id="site-footer"></footer>\n</body>\n</html>\n')
print('built')

# Cache-busting: add ?v=<content hash> to every asset link so browsers fetch new files after each update
import hashlib, re
def ver(path):
    return hashlib.sha1((root/path).read_bytes()).hexdigest()[:8]
for p in pages:
    f = root/f'{p}.html'; html = f.read_text()
    html = re.sub(r'(src|href)="(assets/(?:js|css)/[A-Za-z0-9_.-]+\.(?:js|css))"', lambda m: f'{m.group(1)}="{m.group(2)}?v={ver(m.group(2))}"', html)
    f.write_text(html)
print('versioned')
