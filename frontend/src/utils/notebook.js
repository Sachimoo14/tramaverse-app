import '@/styles/notebook.css'

export class Notebook {
  static get toolbox(){return {title:'Notebook / Catatan',icon:'<svg width="18" height="18" viewBox="0 0 18 18"><path d="M4 2h11v14H4zM2 5h4M2 9h4M2 13h4" fill="none" stroke="currentColor"/></svg>'}}
  static get isReadOnlySupported(){return true}
  constructor({data,readOnly,block}){this.data={title:'Catatan Kecil',text:'',...data};this.readOnly=readOnly;this.block=block}
  render(){
    const wrapper=document.createElement('section');wrapper.className='lesson-notebook-block'
    if(this.readOnly){
      const title=document.createElement('h3');title.textContent=this.data.title
      const text=document.createElement('p');text.textContent=this.data.text;text.style.whiteSpace='pre-wrap'
      wrapper.append(title,text);return wrapper
    }
    const help=document.createElement('p');help.textContent='Catatan admin ini akan ditampilkan kepada peserta di materi lesson.';wrapper.append(help)
    for(const [field,label,multiline]of [['title','Judul Catatan',false],['text','Isi Catatan untuk Peserta',true]]){
      const wrap=document.createElement('label');wrap.textContent=label
      const input=document.createElement(multiline?'textarea':'input');input.value=this.data[field]||'';if(multiline)input.rows=5
      input.oninput=()=>{this.data[field]=input.value;this.block?.dispatchChange()}
      wrap.append(input);wrapper.append(wrap)
    }
    return wrapper
  }
  save(){return {title:this.data.title,text:this.data.text}}
  validate(data){return Boolean(data.text?.trim())}
}