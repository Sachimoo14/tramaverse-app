/* Public presentation adapter. Published native LMS readers remain the data source. */
export async function getPage(page,preview=false){const r=await fetch('/api/method/lms.lms.cms.get_page?'+new URLSearchParams({page,preview:preview?'1':'0'}),{credentials:'same-origin'});if(!r.ok){if(preview&&r.status===403)return getPage(page,false);throw Error('CMS page unavailable')}return (await r.json()).message}
export function fields(page,id){return page?.sections?.find(s=>s.id===id)?.fields||{}}
export function applyFaq(root,data){const f=fields(data,'faq');if(!root||!Object.keys(f).length)return;
 const title=root.querySelector('h2');if(title&&f.title){title.textContent=f.title;title.style.whiteSpace='pre-line'}
 if(f.subtitle)root.querySelector('.faq-intro>p').textContent=f.subtitle;
 const button=root.querySelector('.faq-whatsapp');if(button){if(f.button)button.textContent=f.button;if(f.link)button.href=f.link}
 if(f.image)root.querySelector('.faq-mascot').src=f.image;
 if(Array.isArray(f.items)){const list=root.querySelector('.faq-list');list.replaceChildren();for(const item of f.items){const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent=item.question;p.textContent=item.answer;d.append(s,p);list.append(d)}}
}
export function applyFooter(root,data){if(!root)return;const f=fields(data,'footer'),navigation=fields(data,'navigation').links||[];
 if(f.logo)root.querySelector('.home-footer-brand img').src=f.logo;
 const paragraph=root.querySelector('.home-footer-brand p');if(paragraph&&(f.tagline||f.description)){paragraph.replaceChildren();const strong=document.createElement('strong');strong.textContent=f.tagline||'';paragraph.append(strong,document.createElement('br'),document.createTextNode(f.description||''))}
 const contacts=root.querySelectorAll('.footer-contact-link');if(contacts[0]){if(f.whatsapp)contacts[0].href=f.whatsapp;const span=contacts[0].querySelector('span');if(span&&f.phone){const small=span.querySelector('small');span.replaceChildren(document.createTextNode(f.phone));if(small)span.append(small)}}
 if(contacts[1]&&f.email){contacts[1].href='mailto:'+f.email;contacts[1].lastElementChild.textContent=f.email}
 if(f.mascot)root.querySelector('.footer-mascots').src=f.mascot;
 const names={home:'Home',courses:'Courses',roadmap:'Roadmap',articles:'Blog'};for(const item of navigation){const a=root.querySelector('[data-menu="'+names[item.key]+'"]');if(a){a.href=item.url;a.textContent=item.label}}
 for(const key of ['instagram','tiktok','youtube','facebook','linkedin']){if(!f[key])continue;let item=[...root.querySelectorAll('.footer-socials a,.footer-socials [role=img]')].find(n=>(n.getAttribute('aria-label')||'').toLowerCase().startsWith(key));if(!item)continue;if(item.tagName!=='A'){const a=document.createElement('a');a.innerHTML=item.innerHTML;a.setAttribute('aria-label',item.getAttribute('aria-label'));item.replaceWith(a);item=a}item.href=f[key];item.target='_blank';item.rel='noopener noreferrer'}
}
export function applyFields(root,values){if(!root)return;
 applyStyles(root,values.typography||{});
 if(values.title){const title=root.querySelector('h1,h2,h3');if(title)title.textContent=values.title}
 if(values.subtitle){const p=root.querySelector('p');if(p)p.textContent=values.subtitle}
 if(values.image){const image=root.querySelector('img');if(image)image.src=values.image}
 const buttons=root.querySelectorAll('a,button');if(values.button&&buttons[0])buttons[0].textContent=values.button;if(values.link&&buttons[0]?.tagName==='A')buttons[0].href=values.link;if(values.secondary_button&&buttons[1])buttons[1].textContent=values.secondary_button;
 applyExtras(root,values);
}
export function applyStyles(root,values){if(!root||!values)return;
 const size=(el,value)=>{const n=Number(value);if(el&&n>=8&&n<=200)el.style.fontSize=n+'px'};
 const title=root.querySelector('h1,h2,h3'),body=root.querySelector('p');size(title,values.title_size);size(body,values.body_size);
 if(title&&typeof values.bold==='boolean')title.style.fontWeight=values.bold?'700':'400';
 if(['Arial','Poppins','Inter','Georgia','system-ui'].includes(values.font_family))root.style.fontFamily=values.font_family+',sans-serif';
 const image=root.querySelector('.roadmap-hero-character,.tara-hero-mascot,img');
 if(image&&Number(values.image_width)>0&&Number(values.image_width)<=100)image.style.width=values.image_width+'%';
 if(image&&Number(values.image_height)>0&&Number(values.image_height)<=1500){image.style.height=values.image_height+'px';image.style.objectFit='contain'}
}
export function applyExtras(root,values){if(!root)return;
 if(values.label){let label=root.querySelector(':scope>.cms-section-label,.roadmap-hero-chip');if(!label){label=document.createElement('span');label.className='cms-section-label';Object.assign(label.style,{display:'inline-block',padding:'6px 12px',borderRadius:'99px',background:'#efecff',color:'#4535a1'});root.prepend(label)}label.textContent=values.label}
 if(values.empty_state){const empty=root.querySelector('[data-cms-empty-state],[role=status].empty-state,.empty-state');if(empty)empty.textContent=values.empty_state}
 if(Array.isArray(values.floating_cards)){
  const tips=root.querySelectorAll('.tara-tip');
  if(tips.length){values.floating_cards.forEach((item,i)=>{const tip=tips[i];if(!tip)return;tip.querySelector('strong').textContent=item.title||'';tip.querySelector('small').textContent=item.subtitle||'';if(item.image){let img=tip.querySelector('img');if(!img){img=document.createElement('img');Object.assign(img.style,{width:'32px',height:'32px',objectFit:'contain'});tip.prepend(img)}img.src=item.image;img.alt=''}})}
  else{let list=root.querySelector(':scope>.cms-floating-cards');if(!list){list=document.createElement('div');list.className='cms-floating-cards';Object.assign(list.style,{display:'flex',flexWrap:'wrap',gap:'12px',margin:'18px 0'});root.append(list)}list.replaceChildren();for(const item of values.floating_cards){const card=document.createElement(item.link?'a':'div');if(item.link)card.href=item.link;Object.assign(card.style,{display:'flex',alignItems:'center',gap:'10px',padding:'12px 16px',borderRadius:'14px',background:'#efecff',color:'#20284f',boxShadow:'0 4px 12px #17233c15'});if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';Object.assign(img.style,{width:'36px',height:'36px',objectFit:'contain'});card.append(img)}const copy=document.createElement('div'),title=document.createElement('strong'),p=document.createElement('p');title.textContent=item.title||'';p.textContent=item.subtitle||'';p.style.margin='4px 0 0';copy.append(title,p);card.append(copy);list.append(card)}}
 }
 if(values.paragraph||values.rich_text){let p=root.querySelector('.cms-extra-copy');if(!p){p=document.createElement('div');p.className='cms-extra-copy';root.append(p)}if(values.rich_text){const doc=new DOMParser().parseFromString(values.rich_text,'text/html');doc.querySelectorAll('script,iframe,object,style,link,form').forEach(n=>n.remove());doc.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{if(a.name.startsWith('on')||/javascript:/i.test(a.value))n.removeAttribute(a.name)}));p.replaceChildren(...doc.body.childNodes)}else p.textContent=values.paragraph}
}
export function applySeo(page){const seo=page?.seo||{};if(seo.title)document.title=seo.title;for(const [name,value]of [['robots',seo.noindex?'noindex, nofollow':'index, follow'],['description',seo.description],['og:title',seo.title],['og:description',seo.description],['og:image',seo.og_image]]){if(!value)continue;const attribute=name.startsWith('og:')?'property':'name';let el=document.head.querySelector('meta['+attribute+'="'+name+'"]');if(!el){el=document.createElement('meta');el.setAttribute(attribute,name);document.head.append(el)}el.content=value}if(seo.canonical){let el=document.head.querySelector('link[rel=canonical]');if(!el){el=document.createElement('link');el.rel='canonical';document.head.append(el)}el.href=seo.canonical}}
