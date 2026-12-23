// Read-only table previews use their own dialog, outside the live table.
const TableCoach=(()=>{
 function add(parent,tag,text='',className=''){
  const node=document.createElement(tag)
  if(tag==='button')node.type='button'
  node.className=className
  node.textContent=text
  parent.append(node)
  return node
 }
 function panel(id,title){
  const dialog=add(document.body,'dialog','','coach')
  dialog.id=id
  dialog.setAttribute('aria-labelledby',id+'Title')
  const header=add(dialog,'header')
  add(header,'h2',title).id=id+'Title'
  add(header,'button','Close').onclick=()=>dialog.close()
  const body=add(dialog,'div','','coachBody')
  return {body,dialog,show(){dialog.showModal();dialog.scrollTop=0}}
 }
 return {add,panel}
})()
