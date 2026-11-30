import { onMounted, onBeforeUnmount, nextTick } from 'vue'

// Only presentation changes here. Native data resources remain untouched.
export function useCmsPresentation(page, root, selectors, options = {}) {
	let observer, disposed=false
	onMounted(async()=>{
		try {
			const url=new URL('/assets/lms/cms/public.js?v=3',location.origin).href
			const cms=await import(/* @vite-ignore */ url)
			const data=await cms.getPage(page,new URLSearchParams(location.search).get('cmsPreview')==='1')
			await nextTick();if(disposed||!root.value)return
			const apply=()=>{
				observer?.disconnect();const parents=new Map()
				for(const [index,s] of data.sections.entries()){
					const node=root.value.querySelector(selectors[s.id]||'[data-cms-section="'+s.id+'"]');if(!node)continue
					node.hidden=s.enabled===false
					if(['courses','posts','foundation','paths'].includes(s.id)){
						if(Object.keys(s.fields||{}).length){let copy=node.querySelector(':scope>.cms-editorial-copy');if(!copy){copy=document.createElement('div');copy.className='cms-editorial-copy';copy.innerHTML='<h2></h2><p></p>';node.prepend(copy)}cms.applyFields(copy,s.fields||{})}
					}else if(node.dataset.cmsResourceManaged==='true'){cms.applyExtras(node,s.fields||{});cms.applyStyles(node,s.fields?.typography||{})}
					else cms.applyFields(node,s.fields||{})
					const items=parents.get(node.parentElement)||[];items.push({node,index});parents.set(node.parentElement,items)
				}
				if(options.reorder!==false)for(const[parent,items]of parents)if(items.length>1){parent.style.display='flex';parent.style.flexDirection='column';for(const{node,index}of items)node.style.order=index}
				cms.applySeo(data);observer?.observe(root.value,{childList:true,subtree:true})
			}
			observer=new MutationObserver(apply);apply()
		} catch { /* Existing presentation remains available if CMS cannot load. */ }
	})
	onBeforeUnmount(()=>{disposed=true;observer?.disconnect()})
}
