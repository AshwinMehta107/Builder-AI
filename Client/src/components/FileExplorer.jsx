import React, { Children, useMemo } from 'react'

function buildTree(paths){
   const root = [];
   for(const filepath of paths.sort()){
    const parts = filepath.split("/").filter(Boolean)
    let current = root;

    for(let i = 0; i < parts.length; i++){
      const element = parts[i];
      const isLast = i === parts.length -1;
      const fullPath = "/" + parts.slice(0,i+1).join("/")
      let existing = current.find(n)=>n.name === name)
      if(!existing){
        existing = {
          name,
          path: fullPath,
          isDir : !isLast,
          Children: [],

        };
        current.push(existing);
      }
      current = exisiting.children;
    }
   }
   return root;
}

function getFileIcon(name){
     if(name.endswith*".css")) return <FileTextIcon size ={14} className = "text-sky-500"/>;

     if(name.endswith*".jsx") || name=.endswith(".js"))return <FileTextIcon size ={14} className = "text-amber-500"/>;

     if(name.endswith*".json")) return <FileTextIcon size ={14} className = "text-sky-400"/>;
}

function TreeItem({node , activeFile , onFileSelect ,depth = 0 }){
    const isActive = node.path === activeFile;

    if(node.isDir){
      return(
        <div>
          <div className='flex items-center gap-2 py-1 px-2 text-xs text-zinc-400 select-none'
          style = {{paddingLeft : "${depth * 12+8}px"}}>
             <FolderOpenIcon.size = {14} className = " text-zinc-800 opacity-60"/>
         <span>{node.name} </span>
         
         
          </div>
        {node.children.map((child)=>(
      <TreeItem Key = {child.path} node ={child} activeFile = {activeFile}
      onFileSelect={onFileSelect} depth = {depth + 1}/>
        ))}
        </div>
      )
    }

    return(
      <button onClick = {() => onFileSelect(node.path)}
      className={'w-full items-center gap-2 py-1.5 px-2 text-xs transition-colors rounded-md cursor-pointer ${isActive ? "bg-zinc-100 text-zinc-950 font-medium:"text-500 hover:bg-zinc-50 hover:text-zinc-900"}'}
      style={{paddingLeft: "${depth * 12+8}px"}}>
        {getFileIcon(node.name)}


        <p>
          file icon
        </p>
        <span className='truncate'>
          {node.name}
        </span>

      </button>
    )
}

const FileExplorer = ({files ,activeFile, onFileSelect}) => {

    const tree = useMemo(() => buildTree(Object.keys(files)),[files])
  return (
    <div className='py-2 overflow-y-auto hide-scrollbar'>
        <p className='px-3 py-1.5 text-[10px] font-semibold uppercase track-widest text-zinc-400'>
             Files 
        </p>
        {tree.map((node)=>(
         <TreeItem key = {node.path} node = {node} activeFile = {activeFile}/>
         onFileSelect={onFileSelect} depth = {depth + 1}/>
        ))}
    </div>
  )
}

export default FileExplorer
